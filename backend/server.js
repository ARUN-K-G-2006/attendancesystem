/**
 * CORE NODE.JS SERVER (server.js)
 * Handles student registration, AI trigger UI state, and Express app initialization.
 * Integrates with Phase 4 Attendance Controllers.
 * * FIX IMPLEMENTED:
 * The AI Trigger now dynamically selects the semester based on the current date,
 * ensuring attendance is never accidentally written to the wrong semester bucket.
 */

const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const path = require('path');
const axios = require('axios');
const fs = require('fs');
const cron = require('node-cron');

// Import newly created Phase 4 Attendance Controller components
const { attendanceRouter, configRouter, markAbsentJob } = require('./src/controllers/attendanceController');

// Initialize Environment Variables
dotenv.config();

// Initialize Express Application
const app = express();

// Configure CORS for React Frontend communication
app.use(cors({ 
    origin: 'http://localhost:3000', 
    credentials: true 
}));

// Parse incoming JSON payloads
app.use(express.json());

// ---------------------------------------------------------
// EXTERNAL ROUTER MOUNTING
// ---------------------------------------------------------
// Mount the external routers without touching old endpoints
app.use('/api/attendance', attendanceRouter);
app.use('/api/config', configRouter);

// ---------------------------------------------------------
// DIRECTORY INITIALIZATION
// ---------------------------------------------------------
const TARGET_REGISTRATION_DIR = path.join(__dirname, '../ai_service/photos/registered_students');
const FRONTEND_PHOTO_DIR = path.join(__dirname, '../frontend/public/registered_students');

// Check if the backend AI directory exists, if not, create it securely
if (!fs.existsSync(TARGET_REGISTRATION_DIR)) {
    console.log("[INIT] Creating backend AI registration directory...");
    fs.mkdirSync(TARGET_REGISTRATION_DIR, { recursive: true });
}

// ============================================================================
// LOGIC FIX: PREVENT CRASH ON NEW LAPTOP
// We must ensure the Frontend public directory exists before copying files to it!
// ============================================================================
if (!fs.existsSync(FRONTEND_PHOTO_DIR)) {
    console.log("[INIT] Creating frontend UI photo directory...");
    fs.mkdirSync(FRONTEND_PHOTO_DIR, { recursive: true });
}

// ---------------------------------------------------------
// DATABASE CONNECTION POOL
// ---------------------------------------------------------
// Establish a robust connection pool to MySQL to prevent connection drops
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'attendance_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// ---------------------------------------------------------
// MULTER CONFIGURATION FOR IMAGE UPLOADS
// ---------------------------------------------------------
const storage = multer.diskStorage({
    destination: (req, file, cb) => { 
        // Route uploads directly to the AI service's directory
        cb(null, TARGET_REGISTRATION_DIR); 
    },
    filename: (req, file, cb) => { 
        // Save as raw numeral (e.g. 316.png) to match existing frontend UI assets
        const rawNumber = req.body.roll_number.replace('24EC', '');
        cb(null, rawNumber + '.png'); 
    }
});

// Initialize Multer with the defined storage engine
const upload = multer({ storage: storage });

// ---------------------------------------------------------
// STATE MANAGEMENT FOR REACT DASHBOARD UI
// ---------------------------------------------------------
// Ephemeral live state to control the CameraDashboard UI
let currentLiveState = { 
    status: 'SCANNING', 
    data: null, 
    timestamp: null 
};

// Tracks the last time a face was verified to manage auto-reset
let lastTriggerTime = Date.now();

/**
 * GET /api/live-state
 * Polled continuously by React frontend to display live camera detection results
 */
app.get('/api/live-state', (req, res) => {
    // Auto-reset UI back to scanning if 5 seconds have passed since last trigger
    if (currentLiveState.status !== 'SCANNING' && (Date.now() - lastTriggerTime > 5000)) {
        currentLiveState = { 
            status: 'SCANNING', 
            data: null, 
            timestamp: null 
        };
    }
    res.json(currentLiveState);
});

/**
 * POST /api/live-state/clear
 * Manually resets the dashboard UI state back to default
 */
app.post('/api/live-state/clear', (req, res) => {
    currentLiveState = { 
        status: 'SCANNING', 
        data: null, 
        timestamp: null 
    };
    res.json({ success: true });
});

// ---------------------------------------------------------
// AI TRIGGER ENDPOINT (Updates UI & Secondary DB Sync)
// ---------------------------------------------------------
app.post('/api/ai/trigger', async (req, res) => {
    const { status, roll_number, confidence } = req.body;
    
    // Update the cooldown tracker
    lastTriggerTime = Date.now();

    console.log(`[NODE] Received Trigger: ${status} for ${roll_number}`);

    // Handle UNKNOWN Face detection (Updates UI to Red Warning)
    if (status === 'UNKNOWN') {
        currentLiveState = { 
            status: 'UNKNOWN', 
            data: null, 
            timestamp: Date.now() 
        };
        return res.json({ message: "Unknown target flagged." });
    }

    // Handle KNOWN Face detection (Updates UI to Green Success)
    if (status === 'KNOWN' && roll_number) {
        try {
            // Fetch student profile to display on React Dashboard
            const [studentRows] = await pool.query(
                'SELECT roll_number, full_name, class, section, department, photo_path FROM students WHERE roll_number = ?',
                [roll_number]
            );

            // Safety check if face is known but DB record was somehow deleted
            if (studentRows.length === 0) {
                currentLiveState = { 
                    status: 'UNKNOWN', 
                    data: null, 
                    timestamp: Date.now() 
                };
                return res.json({ message: "Student profile not found in DB." });
            }

            // Get Active Period for UI display
            const [periodRows] = await pool.query(
                "SELECT period_number FROM periods WHERE CURTIME() BETWEEN start_time AND end_time LIMIT 1"
            );

            const currentPeriod = periodRows.length > 0 ? periodRows[0].period_number : 0;
            
            // ====================================================================
            // LOGIC FIX: Native IST Date extraction to prevent "Tomorrow" shift
            // ====================================================================
            const now = new Date();
            const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
            const formatter = new Intl.DateTimeFormat('en-US', options);
            const parts = formatter.formatToParts(now);
            const dateMap = {};
            parts.forEach(p => dateMap[p.type] = p.value);
            const currentDate = `${dateMap.year}-${dateMap.month}-${dateMap.day}`;
            // ====================================================================
            
            // ====================================================================
            // LOGIC FIX: Date-Bound Semester Lookup
            // Ensures we write to the semester that owns today's date, 
            // not just the one marked as "is_active".
            // ====================================================================
            const [semResults] = await pool.query(
                'SELECT semester_name, academic_year FROM semester_config WHERE ? BETWEEN start_date AND end_date LIMIT 1',
                [currentDate]
            );
            
            const semName = semResults.length > 0 ? semResults[0].semester_name : 'Unknown';
            const acYear = semResults.length > 0 ? semResults[0].academic_year : 'Unknown';
            
            console.log(`[AI SYNC] Marking attendance for ${semName} (${currentDate})`);

            // Secondary DB sync - matches the logic inside attendanceController.js
            // Uses ON DUPLICATE KEY UPDATE to respect the unique constraints
            await pool.query(
                `INSERT INTO attendance
                (roll_number, period_number, marked_date, marked_at, confidence_score, status, semester, academic_year)
                VALUES (?, ?, ?, NOW(), ?, 'PRESENT', ?, ?)
                ON DUPLICATE KEY UPDATE status = 'PRESENT', marked_at = NOW(), confidence_score = VALUES(confidence_score)`,
                [roll_number, currentPeriod, currentDate, confidence || 95.0, semName, acYear]
            );

            // Update UI state with success payload (Forced to IST time format)
            currentLiveState = {
                status: 'KNOWN',
                data: {
                    ...studentRows[0],
                    period: currentPeriod,
                    time_marked: new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })
                },
                timestamp: Date.now()
            };

            res.json({ message: "Attendance documented and UI updated." });
            
        } catch (error) {
            console.error("Database error during AI trigger:", error);
            res.status(500).json({ error: "Transaction failure." });
        }
    }
});

// ---------------------------------------------------------
// STUDENT CRUD ENDPOINTS
// ---------------------------------------------------------

/**
 * NEW: GET /api/students
 * Fetches all registered students dynamically for the Ledger UI
 */
app.get('/api/students', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT roll_number, full_name, photo_path FROM students ORDER BY roll_number ASC');
        res.json({ success: true, students: rows });
    } catch (error) {
        console.error("Fetch All Students Error:", error);
        res.status(500).json({ success: false, message: "Error fetching student list." });
    }
});

/**
 * POST /api/students/register
 * Registers a new student and saves their image
 */
app.post('/api/students/register', upload.single('photo'), async (req, res) => {
    const { 
        roll_number, 
        full_name, 
        class: cls, 
        section, 
        department, 
        year, 
        email, 
        phone 
    } = req.body;
    
    // Explicitly format path using ONLY the numeral part to match the UI!
    const rawNumber = roll_number.replace('24EC', '');
    const photo_path = `/registered_students/${rawNumber}.png`;
    
    // Ensure the frontend folder also gets the copy so UI updates automatically
    const srcPath = path.join(TARGET_REGISTRATION_DIR, `${rawNumber}.png`);
    const destPath = path.join(FRONTEND_PHOTO_DIR, `${rawNumber}.png`);
    
    try {
        fs.copyFileSync(srcPath, destPath);
    } catch (copyErr) {
        console.warn("[WARNING] Could not sync photo to frontend. It may not display immediately:", copyErr);
    }

    try {
        await pool.query(
            `INSERT INTO students 
             (roll_number, full_name, class, section, department, year, email, phone, photo_path)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [roll_number, full_name, cls, section, department, parseInt(year), email || '', phone || '', photo_path]
        );

        // Signal Python AI Service to INCREMENTALLY update the face encodings matrix
        try { 
            await axios.post('http://localhost:5001/api/ai/reload', {
                action: 'add',
                roll_number: roll_number,
                photo_path: photo_path
            }); 
        } catch(e) {
            console.warn("[WARNING] AI Engine offline. Will load on next boot.");
        }

        res.status(201).json({ success: true, message: "Student recorded." });
        
    } catch (error) {
        console.error("Registration Error:", error);
        res.status(500).json({ success: false, message: "Registration error." });
    }
});

/**
 * GET /api/students/:roll_number
 * Fetch a single student record
 */
app.get('/api/students/:roll_number', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM students WHERE roll_number = ?', 
            [req.params.roll_number]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Student not found in database.' });
        }

        res.json({ success: true, student: rows[0] });
        
    } catch (error) {
        console.error("Fetch Student Error:", error);
        res.status(500).json({ success: false, message: "Error fetching student details." });
    }
});

/**
 * PUT /api/students/:roll_number
 * Modify an existing student record
 */
app.put('/api/students/:roll_number', async (req, res) => {
    const { 
        full_name, 
        class: cls, 
        section, 
        department, 
        year, 
        email, 
        phone 
    } = req.body;

    try {
        const [result] = await pool.query(
            `UPDATE students 
             SET full_name=?, class=?, section=?, department=?, year=?, email=?, phone=? 
             WHERE roll_number=?`,
            [full_name, cls, section, department, parseInt(year), email || '', phone || '', req.params.roll_number]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Student not found.' });
        }

        res.json({ success: true, message: 'Student records updated successfully!' });
        
    } catch (error) {
        console.error("Update Student Error:", error);
        res.status(500).json({ success: false, message: "Database update failed." });
    }
});

/**
 * DELETE /api/students/:roll_number
 * Completely remove a student and delete their local image file
 */
app.delete('/api/students/:roll_number', async (req, res) => {
    try {
        // First, find the path of the photo to delete
        const [rows] = await pool.query(
            'SELECT photo_path FROM students WHERE roll_number = ?', 
            [req.params.roll_number]
        );

        if (rows.length > 0 && rows[0].photo_path) {
            const fullPath = path.join(__dirname, '../ai_service/photos', rows[0].photo_path);
            const frontendPath = path.join(__dirname, '../frontend/public', rows[0].photo_path);
            
            // Unlink (delete) the files from disk if they exist securely
            // Wrapped in TRY/CATCH blocks so missing files do not crash the route
            if (fs.existsSync(fullPath)) {
                try {
                    fs.unlinkSync(fullPath);
                } catch(e) {
                    console.error("Error unlinking AI photo:", e);
                }
            }
            if (fs.existsSync(frontendPath)) {
                try {
                    fs.unlinkSync(frontendPath);
                } catch(e) {
                    console.error("Error unlinking UI photo:", e);
                }
            }
        }

        // Remove record from the database
        await pool.query('DELETE FROM students WHERE roll_number = ?', [req.params.roll_number]);

        // Signal Python AI Service to INCREMENTALLY remove the face from memory
        try { 
            await axios.post('http://localhost:5001/api/ai/reload', {
                action: 'remove',
                roll_number: req.params.roll_number
            }); 
        } catch(e) {
            console.warn("[WARNING] AI Engine offline. Database updated.");
        }

        res.json({ success: true, message: 'Student completely removed from system.' });
        
    } catch (error) {
        console.error("Delete Student Error:", error);
        res.status(500).json({ success: false, message: "Failed to delete student." });
    }
});

// ----------------------------------------------------------------------
// AUTOMATED CRON SCHEDULER: Official College Periods (Monday-Saturday)
// ----------------------------------------------------------------------
cron.schedule('35 9 * * 1-6', () => markAbsentJob(1), { timezone: "Asia/Kolkata" });
cron.schedule('25 10 * * 1-6', () => markAbsentJob(2), { timezone: "Asia/Kolkata" });
cron.schedule('15 11 * * 1-6', () => markAbsentJob(3), { timezone: "Asia/Kolkata" });
cron.schedule('25 12 * * 1-6', () => markAbsentJob(4), { timezone: "Asia/Kolkata" });
cron.schedule('15 13 * * 1-6', () => markAbsentJob(5), { timezone: "Asia/Kolkata" });
cron.schedule('20 15 * * 1-6', () => markAbsentJob(6), { timezone: "Asia/Kolkata" });
cron.schedule('10 16 * * 1-6', () => markAbsentJob(7), { timezone: "Asia/Kolkata" });

// ---------------------------------------------------------
// SERVER INITIALIZATION
// ---------------------------------------------------------
const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Core Routing Hub listening on port ${PORT}`);
    console.log("[CRON] Absent Marking automation systems initialized and standing by.");
});