/**
 * ATTENDANCE CONTROLLER
 * Handles all core database interactions for the Attendance System.
 * Includes Semester Configuration, Auto-Absent Syncing, and AI Marking.
 * * ARCHITECTURE UPDATE: 
 * The system no longer pre-populates 'NM' (Not Marked) rows into the database.
 * The database strictly stores verifiable actions: PRESENT, ABSENT, and OD.
 * Percentages are calculated dynamically against the total expected periods.
 */

const express = require('express');
const mysql = require('mysql2/promise');
require('dotenv').config();

const attendanceRouter = express.Router();
const configRouter = express.Router();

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
// HELPER FUNCTIONS
// ---------------------------------------------------------

/**
 * Fetches the currently active semester configuration.
 * Formats dates explicitly via MySQL to avoid JS timezone shifts.
 * * @returns {Object|null} Active semester configuration including holidays
 */
async function getActiveSemester() {
    // Ask MySQL to explicitly format the dates as strings to prevent JS timezone offsets
    const [rows] = await pool.query(`
        SELECT *, 
        DATE_FORMAT(start_date, '%Y-%m-%d') AS formatted_start,
        DATE_FORMAT(end_date, '%Y-%m-%d') AS formatted_end
        FROM semester_config WHERE is_active = 1 LIMIT 1
    `);
    
    if (rows.length > 0) {
        return {
            ...rows[0],
            start_date: rows[0].formatted_start, // Force string injection
            end_date: rows[0].formatted_end,     // Force string injection
            holidays: rows[0].holidays ? JSON.parse(rows[0].holidays) : []
        };
    }
    return null;
}

/**
 * Calculates the current academic period based strictly on local IST time.
 * Returns null if outside of designated school hours or during breaks.
 * * @returns {Number|null} Period number (1-7) or null if out of bounds
 */
function getCurrentPeriod() {
    // ====================================================================
    // FIX: EXACT IST TIMEZONE CALCULATION (Prevents "Tomorrow" Bug)
    // ====================================================================
    // Previously: const istTime = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
    // If the server was already in IST, adding 5.5 hours pushed it into tomorrow!
    // We now use native localized strings to guarantee accurate day boundaries.
    const now = new Date();
    const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
    const formatter = new Intl.DateTimeFormat('en-US', options);
    const parts = formatter.formatToParts(now);
    const dateMap = {};
    parts.forEach(p => dateMap[p.type] = p.value);
    
    const h = parseInt(dateMap.hour, 10);
    const min = parseInt(dateMap.minute, 10);
    const time = h * 60 + min;
    // ====================================================================

    // Strict time boundary checks for the 7 periods
    if (time >= 8 * 60 + 40 && time < 9 * 60 + 35) return 1;
    if (time >= 9 * 60 + 35 && time < 10 * 60 + 25) return 2;
    if (time >= 10 * 60 + 25 && time < 11 * 60 + 15) return 3;
    if (time >= 11 * 60 + 15 && time < 11 * 60 + 35) return null; // Break
    if (time >= 11 * 60 + 35 && time < 12 * 60 + 25) return 4;
    if (time >= 12 * 60 + 25 && time < 13 * 60 + 15) return 5;
    if (time >= 13 * 60 + 15 && time < 14 * 60 + 20) return null; // Break
    if (time >= 14 * 60 + 20 && time < 15 * 60 + 20) return 6;
    if (time >= 15 * 60 + 20 && time < 16 * 60 + 10) return 7;
    
    return null;
}

/**
 * Aggressive Auto-Absent Synchronizer
 * Dynamic Self-Healing Logic: Identifies any past period where a student 
 * has NO record at all (meaning they failed to scan).
 */
async function syncPastAbsents() {
    try {
        // ====================================================================
        // FIX: EXACT IST TIMEZONE CALCULATION (Prevents "Tomorrow" Bug)
        // ====================================================================
        const now = new Date();
        const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const parts = formatter.formatToParts(now);
        const dateMap = {};
        parts.forEach(p => dateMap[p.type] = p.value);
        
        const y = dateMap.year;
        const m = dateMap.month;
        const d = dateMap.day;
        const todayStr = `${y}-${m}-${d}`;
        const h = parseInt(dateMap.hour, 10);
        const min = parseInt(dateMap.minute, 10);
        const time = h * 60 + min;
        // ====================================================================

        const semConfig = await getActiveSemester();
        if (!semConfig) return;

        // --------------------------------------------------------------------
        // Step 1: Legacy Cleanup (Just in case an admin manually added 'NM')
        // --------------------------------------------------------------------
        await pool.query(
            `DELETE FROM attendance
             
             WHERE marked_date < ? AND (status = 'NM' OR status = 'ABSENT' OR status IS NULL OR status = '')`,
            [todayStr]
        );

        let pastPeriodToday = 0;
        
        // Calculate exactly which periods have fully concluded today
        if (time >= 15 * 60 + 20) pastPeriodToday = 7;
        else if (time >= 14 * 60 + 20) pastPeriodToday = 6;
        else if (time >= 12 * 60 + 25) pastPeriodToday = 5;
        else if (time >= 11 * 60 + 35) pastPeriodToday = 4;
        else if (time >= 10 * 60 + 25) pastPeriodToday = 3;
        else if (time >= 9 * 60 + 35) pastPeriodToday = 2;
        else if (time >= 8 * 60 + 40) pastPeriodToday = 1;

        if (pastPeriodToday > 0) {
            await pool.query(
                `DELETE FROM attendance
                 
                 WHERE marked_date = ? AND period_number <= ? AND (status = 'NM' OR status = 'ABSENT' OR status IS NULL OR status = '')`,
                [todayStr, pastPeriodToday]
            );
        }

        // ====================================================================
        // Step 2: DYNAMIC ABSENT INSERTION FOR MISSED SCANS
        // Finds any valid school period in the past where the student has NO 
        // record, and evaluates it.
        // ====================================================================
        
        const [students] = await pool.query('SELECT roll_number FROM students');
        if (students.length === 0) return;

        // Fetch existing records up to today to avoid inserting duplicates
        const [existingRecords] = await pool.query(
            `SELECT roll_number, DATE_FORMAT(marked_date, '%Y-%m-%d') as marked_date, period_number 
             FROM attendance 
             WHERE semester = ? AND academic_year = ? AND marked_date <= ?`,
            [semConfig.semester_name, semConfig.academic_year, todayStr]
        );

        // Hash map for O(1) lightning-fast lookups
        const attendanceMap = new Set();
        existingRecords.forEach(r => {
            attendanceMap.add(`${r.roll_number}_${r.marked_date}_${r.period_number}`);
        });

        const startObj = new Date(semConfig.start_date + 'T00:00:00');
        const endObj = new Date(todayStr + 'T00:00:00');
        let curr = new Date(startObj);
        
        const holidaySet = new Set(semConfig.holidays || []);
        const missingAbsents = [];

        // Loop through the calendar from Semester Start up to Today
        while (curr <= endObj) {
            const cy = curr.getFullYear();
            const cm = String(curr.getMonth() + 1).padStart(2, '0');
            const cd = String(curr.getDate()).padStart(2, '0');
            const cDateStr = `${cy}-${cm}-${cd}`;

            // Ensure it is a valid school day
            if (curr.getDay() !== 0 && !holidaySet.has(cDateStr)) {
                // If it is today, only check periods that have fully concluded. 
                // If it is a past day, check all 7 periods.
                const maxPeriod = (cDateStr === todayStr) ? pastPeriodToday : 7;
                
                for (let p = 1; p <= maxPeriod; p++) {
                    for (const s of students) {
                        const lookupKey = `${s.roll_number}_${cDateStr}_${p}`;
                        
                        // If the student doesn't exist in the map, they missed the scan!
                        if (!attendanceMap.has(lookupKey)) {
                            missingAbsents.push([
                                s.roll_number, 
                                cDateStr, 
                                p, 
                                'ABSENT', 
                                semConfig.semester_name, 
                                semConfig.academic_year, 
                                new Date()
                            ]);
                        }
                    }
                }
            }
            curr.setDate(curr.getDate() + 1);
        }

        // ====================================================================
        // ARCHITECTURE UPDATE: STOPPING THE DATABASE FLOOD
        // The array `missingAbsents` correctly holds all periods the student missed.
        // However, to prevent DB bloating, we DO NOT INSERT them anymore. 
        // The UI APIs below will calculate these dynamically instead!
        // ====================================================================
        if (missingAbsents.length > 0) {
            /* * BLOCK COMMENTED OUT TO PRESERVE ORIGINAL CODE STRUCTURE:
            const batchSize = 1000; // Chunked to prevent MySQL payload overflow
            for (let i = 0; i < missingAbsents.length; i += batchSize) {
                const batch = missingAbsents.slice(i, i + batchSize);
                await pool.query(
                    `INSERT IGNORE INTO attendance (roll_number, marked_date, period_number, status, semester, academic_year, marked_at)
                     VALUES ?`, [batch]
                );
            }
            */
            console.log(`[SYNC] Evaluated ${missingAbsents.length} missed periods. These will be generated dynamically for the UI without DB bloating.`);
        }

    } catch (e) {
        console.error("Sync Error:", e);
    }
}

// ---------------------------------------------------------
// SEMESTER CONFIGURATION ENDPOINTS
// ---------------------------------------------------------

/**
 * GET: Retrieve the currently active semester
 */
configRouter.get('/semester', async (req, res) => {
    try {
        const activeSem = await getActiveSemester();
        if (!activeSem) {
            return res.json({ semester_number: 1, start_date: '', end_date: '', holidays: [] });
        }
        res.json(activeSem);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch active semester configuration." });
    }
});

/**
 * GET: Retrieve a specific semester by its number
 */
configRouter.get('/semester/:num', async (req, res) => {
    try {
        const [rows] = await pool.query(`
            SELECT *, 
            DATE_FORMAT(start_date, '%Y-%m-%d') AS formatted_start,
            DATE_FORMAT(end_date, '%Y-%m-%d') AS formatted_end
            FROM semester_config WHERE semester_number = ?
        `, [req.params.num]);
        
        if (rows.length > 0) {
            res.json({
                ...rows[0],
                start_date: rows[0].formatted_start,
                end_date: rows[0].formatted_end,
                holidays: rows[0].holidays ? JSON.parse(rows[0].holidays) : []
            });
        } else {
            res.json(null); 
        }
    } catch (error) {
        res.status(500).json({ error: "Database search failed." });
    }
});

/**
 * POST: Save or Update a Semester Configuration
 * NEW ARCHITECTURE: Stops inserting 'NM' rows to save space.
 */
configRouter.post('/semester', async (req, res) => {
    const { semesterNum, startDate, endDate, holidays } = req.body;
    
    const semInt = parseInt(semesterNum);
    const semType = (semInt % 2 !== 0) ? "Odd Sem" : "Even Sem";
    const baseYear = 2024 + Math.floor((semInt - 1) / 2);
    const academicYear = `${baseYear}-${baseYear + 1}`;
    const semesterName = `${semType} ${academicYear}`;
    const holidaysStr = JSON.stringify(holidays || []);

    try {
        // Deactivate all existing semesters first
        await pool.query('UPDATE semester_config SET is_active = 0');

        // Insert or update the new target semester
        await pool.query(
            `INSERT INTO semester_config (semester_number, semester_name, academic_year, start_date, end_date, holidays, is_active)
             VALUES (?, ?, ?, ?, ?, ?, 1)
             ON DUPLICATE KEY UPDATE is_active=1, holidays=?, start_date=?, end_date=?`,
            [semInt, semesterName, academicYear, startDate, endDate, holidaysStr, holidaysStr, startDate, endDate]
        );

        // ====================================================================
        // ARCHITECTURAL SHIFT: STOP PRE-POPULATING 'NM' ROWS
        // ====================================================================
        // The old logic mapped out every single day in the semester and 
        // inserted 'NM' into the database. This caused database bloat and UI 
        // collapse. We now ONLY store Present, Absent, and OD records.
        // 
        // The loop below is preserved strictly for logging and mathematical 
        // verification of the active days configuration.
        // ====================================================================

        let curr = new Date(startDate + 'T00:00:00');
        const last = new Date(endDate + 'T00:00:00');
        const holidaySet = new Set(holidays || []);
        let verifiedSchoolDays = 0;

        while (curr <= last) {
            // Force local IST date generation for mathematical verification
            const y = curr.getFullYear();
            const m = String(curr.getMonth() + 1).padStart(2, '0');
            const d = String(curr.getDate()).padStart(2, '0');
            const dateStr = `${y}-${m}-${d}`;

            // Skip Sundays (0) and declared holidays
            if (curr.getDay() !== 0 && !holidaySet.has(dateStr)) {
                verifiedSchoolDays++;
            }
            curr.setDate(curr.getDate() + 1);
        }

        console.log(`[CONFIG] Semester ${semInt} mapped cleanly.`);
        console.log(`[CONFIG] Expected Valid School Days: ${verifiedSchoolDays}`);
        console.log(`[CONFIG] Total Period Capacity: ${verifiedSchoolDays * 7}`);
        
        // Removed batch insert logic. Clean database maintained!

        res.json({ success: true, message: "Semester Configuration Saved." });
    } catch (error) {
        console.error("Config save error:", error);
        res.status(500).json({ error: "Failed to apply semester configuration." });
    }
});

// ---------------------------------------------------------
// ATTENDANCE ENDPOINTS
// ---------------------------------------------------------

/**
 * POST: Primary AI Face Recognition Trigger Endpoint
 */
attendanceRouter.post('/mark', async (req, res) => {
    const { roll_number, confidence } = req.body;
    const period_number = getCurrentPeriod();

    // Block marking if outside active school periods
    if (period_number === null) {
        return res.status(423).json({ message: "Outside School Hours or Break — Attendance Marking is Paused" });
    }

    try {
        // Verify student exists
        const [studentRows] = await pool.query('SELECT full_name FROM students WHERE roll_number = ?', [roll_number]);
        if (studentRows.length === 0) return res.status(404).json({ message: "Student profile not found in DB." });
        
        // ====================================================================
        // FIX: EXACT IST TIMEZONE CALCULATION (Prevents "Tomorrow" Bug)
        // ====================================================================
        const now = new Date();
        const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const parts = formatter.formatToParts(now);
        const dateMap = {};
        parts.forEach(p => dateMap[p.type] = p.value);
        const marked_date = `${dateMap.year}-${dateMap.month}-${dateMap.day}`;
        // ====================================================================

        const semConfig = await getActiveSemester();
        if (!semConfig) return res.status(400).json({ message: "System Error: No Active Semester Configured." });

        // Explicitly query the database FIRST to accurately trigger Duplicate logic
        const [existingCheck] = await pool.query(
            'SELECT status FROM attendance WHERE roll_number = ? AND marked_date = ? AND period_number = ?',
            [roll_number, marked_date, period_number]
        );

        if (existingCheck.length > 0) {
            const currentStatus = existingCheck[0].status;
            
            // If already marked PRESENT, block it and return 409 to trigger the frontend AI duplicate warning
            if (currentStatus === 'PRESENT') {
                return res.status(409).json({ message: `⚠ Duplicate Entry Detected for Period ${period_number}` });
            }
            
            // If already on Official Duty, protect the record
            if (currentStatus === 'OD') {
                return res.status(200).json({ message: "Student is on Official Duty (OD). Record untouched." });
            }
        }

        // Insert or Update the record to PRESENT safely
        await pool.query(
            `INSERT INTO attendance (roll_number, marked_date, period_number, marked_at, confidence_score, status, semester, academic_year)
             VALUES (?, ?, ?, NOW(), ?, 'PRESENT', ?, ?)
             ON DUPLICATE KEY UPDATE status = 'PRESENT', marked_at = NOW(), confidence_score = VALUES(confidence_score)`,
            [roll_number, marked_date, period_number, confidence || 95.0, semConfig.semester_name, semConfig.academic_year]
        );

        res.status(200).json({ message: "Attendance documented successfully." });

    } catch (error) {
        // Fallback catch for ER_DUP_ENTRY
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: `⚠ Duplicate Entry Detected for Period ${period_number}` });
        }
        console.error("Marking Error:", error);
        res.status(500).json({ error: "Transaction failure." });
    }
});

/**
 * PUT: Admin Manual Override Upsert (Used by StudentDetails Grid)
 */
attendanceRouter.put('/upsert', async (req, res) => {
    const { roll_number, marked_date, period_number, status, semester, academic_year } = req.body;
    try {
        // NM (Reset) requires deletion to revert the row state
        // NEW ARCHITECTURE: If Admin marks 'ABSENT', we delete the row as well! 
        // This triggers the dynamic calculation algorithm, keeping the DB clean!
        if (status === 'NM' || status === 'ABSENT') {
            await pool.query(
                `DELETE FROM attendance 
                 WHERE roll_number = ? AND marked_date = ? AND period_number = ? AND semester = ? AND academic_year = ?`,
                [roll_number, marked_date, period_number, semester, academic_year]
            );
        } else {
            const timeVal = new Date();
            await pool.query(
                `INSERT INTO attendance (roll_number, marked_date, period_number, status, semester, academic_year, marked_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE status = ?, marked_at = ?`,
                [roll_number, marked_date, period_number, status, semester, academic_year, timeVal, status, timeVal]
            );
        }
        res.json({ success: true });
    } catch (error) {
        console.error("Upsert Failure:", error);
        res.status(500).json({ error: error.message || "Database update failed." });
    }
});

/**
 * GET: Retrieve Detailed Log for a Student
 * DYNAMIC ABSENT GENERATOR: Mathematically creates absent rows for the UI 
 * without fetching them from the database.
 */
attendanceRouter.get('/:rollNumber/detail', async (req, res) => {
    try {
        // Keep DB clean and run the non-intrusive evaluation logic
        await syncPastAbsents(); 

        // Prevent data collapse by looking for the specific semester sent by the UI
        const targetSemNum = req.query.sem;
        let targetSemesterName = '';
        let targetAcademicYear = '';
        let semConfig = null;

        if (targetSemNum) {
            // Find the exact semester details the user is asking for
            const [semRows] = await pool.query('SELECT *, DATE_FORMAT(start_date, "%Y-%m-%d") as formatted_start FROM semester_config WHERE semester_number = ?', [targetSemNum]);
            if (semRows.length > 0) {
                semConfig = semRows[0];
                targetSemesterName = semRows[0].semester_name;
                targetAcademicYear = semRows[0].academic_year;
            } else {
                return res.json([]); 
            }
        } else {
            // Fallback to active semester
            semConfig = await getActiveSemester();
            if (!semConfig) return res.json([]);
            targetSemesterName = semConfig.semester_name;
            targetAcademicYear = semConfig.academic_year;
        }

        // ====================================================================
        // ARCHITECTURE UPDATE: Fetch ONLY valid entries (PRESENT and OD).
        // ====================================================================
        const [rows] = await pool.query(
            `SELECT DATE_FORMAT(marked_date, '%Y-%m-%d') as marked_date, period_number, status FROM attendance 
             WHERE roll_number = ? AND semester = ? AND academic_year = ? AND status IN ('PRESENT', 'OD')`,
            [req.params.rollNumber, targetSemesterName, targetAcademicYear]
        );
        
        // Fast Map for Lookups
        const dbMap = {};
        rows.forEach(r => {
            if (!dbMap[r.marked_date]) dbMap[r.marked_date] = {};
            dbMap[r.marked_date][r.period_number] = r.status;
        });

        const finalData = [...rows]; 

        // ====================================================================
        // DYNAMIC ABSENT INJECTION FOR THE UI
        // ====================================================================
        const now = new Date();
        const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false };
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const parts = formatter.formatToParts(now);
        const dateMap = {};
        parts.forEach(p => dateMap[p.type] = p.value);
        
        const todayStr = `${dateMap.year}-${dateMap.month}-${dateMap.day}`;
        const timeInMins = parseInt(dateMap.hour, 10) * 60 + parseInt(dateMap.minute, 10);

        let pastPeriodToday = 0;
        if (timeInMins >= 15 * 60 + 20) pastPeriodToday = 7;
        else if (timeInMins >= 14 * 60 + 20) pastPeriodToday = 6;
        else if (timeInMins >= 12 * 60 + 25) pastPeriodToday = 5;
        else if (timeInMins >= 11 * 60 + 35) pastPeriodToday = 4;
        else if (timeInMins >= 10 * 60 + 25) pastPeriodToday = 3;
        else if (timeInMins >= 9 * 60 + 35) pastPeriodToday = 2;
        else if (timeInMins >= 8 * 60 + 40) pastPeriodToday = 1;

        const startDateStr = semConfig.formatted_start || (semConfig.start_date ? semConfig.start_date.split('T')[0] : null);
        
        if (startDateStr) {
            let curr = new Date(startDateStr + 'T00:00:00');
            const endObj = new Date(todayStr + 'T00:00:00');
            const holidaySet = new Set(semConfig.holidays ? (typeof semConfig.holidays === 'string' ? JSON.parse(semConfig.holidays) : semConfig.holidays) : []);

            while (curr <= endObj) {
                const cy = curr.getFullYear();
                const cm = String(curr.getMonth() + 1).padStart(2, '0');
                const cd = String(curr.getDate()).padStart(2, '0');
                const cDateStr = `${cy}-${cm}-${cd}`;

                // If not Sunday and not Holiday
                if (curr.getDay() !== 0 && !holidaySet.has(cDateStr)) {
                    const maxP = (cDateStr === todayStr) ? pastPeriodToday : 7;
                    for (let p = 1; p <= maxP; p++) {
                        if (!dbMap[cDateStr] || !dbMap[cDateStr][p]) {
                            // Automatically inject ABSENT into the JSON payload for the UI!
                            finalData.push({ marked_date: cDateStr, period_number: p, status: 'ABSENT' });
                        }
                    }
                }
                curr.setDate(curr.getDate() + 1);
            }
        }
        res.json(finalData);
    } catch (error) {
        console.error("Detail Fetch Error:", error);
        res.status(500).json({ error: "Failed to load detail history." });
    }
});

/**
 * GET: Retrieve Summary Statistics for a Student
 * IMPLEMENTS NEW DYNAMIC PERCENTAGE LOGIC BASED ON CONFIGURED DAYS.
 */
attendanceRouter.get('/:rollNumber/summary', async (req, res) => {
    try {
        // Keep DB clean and run non-intrusive evaluations
        await syncPastAbsents(); 

        const targetSemNum = req.query.sem;
        let targetSemesterName = '';
        let targetAcademicYear = '';
        let targetStart = '';
        let targetEnd = '';
        let holidaysString = '[]';

        if (targetSemNum) {
            const [semRows] = await pool.query(`SELECT semester_name, academic_year, holidays, DATE_FORMAT(start_date, '%Y-%m-%d') as start_date, DATE_FORMAT(end_date, '%Y-%m-%d') as end_date FROM semester_config WHERE semester_number = ?`, [targetSemNum]);
            if (semRows.length > 0) {
                targetSemesterName = semRows[0].semester_name;
                targetAcademicYear = semRows[0].academic_year;
                targetStart = semRows[0].start_date;
                targetEnd = semRows[0].end_date;
                holidaysString = semRows[0].holidays;
            } else {
                return res.json({ present: 0, absent: 0, od: 0, percentage: "100.00" });
            }
        } else {
            const sem = await getActiveSemester();
            if (!sem) return res.json({ present: 0, absent: 0, od: 0, percentage: "100.00" });
            targetSemesterName = sem.semester_name;
            targetAcademicYear = sem.academic_year;
            targetStart = sem.start_date;
            targetEnd = sem.end_date;
            holidaysString = JSON.stringify(sem.holidays);
        }

        // Aggregate ONLY actual marked statistics
        const [rows] = await pool.query(
            `SELECT status, COUNT(*) as c FROM attendance 
             WHERE roll_number = ? AND semester = ? AND academic_year = ? AND marked_date >= ? AND marked_date <= ? AND status IN ('PRESENT', 'OD')
             GROUP BY status`,
            [req.params.rollNumber, targetSemesterName, targetAcademicYear, targetStart, targetEnd]
        );
        
        let p = 0, o = 0;
        rows.forEach(r => {
            if (r.status === 'PRESENT') p = r.c;
            else if (r.status === 'OD') o = r.c;
        });

        // ====================================================================
        // NEW DYNAMIC ABSENT CALCULATION
        // ====================================================================
        const startObj = new Date(targetStart + 'T00:00:00');
        const endObj = new Date(targetEnd + 'T00:00:00');
        
        // Exact IST Time Calculation
        const now = new Date();
        const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false };
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const parts = formatter.formatToParts(now);
        const dateMap = {};
        parts.forEach(p => dateMap[p.type] = p.value);
        
        const todayStr = `${dateMap.year}-${dateMap.month}-${dateMap.day}`;
        const todayObj = new Date(todayStr + 'T00:00:00');
        const timeInMins = parseInt(dateMap.hour, 10) * 60 + parseInt(dateMap.minute, 10);

        let pastPeriodToday = 0;
        if (timeInMins >= 15 * 60 + 20) pastPeriodToday = 7;
        else if (timeInMins >= 14 * 60 + 20) pastPeriodToday = 6;
        else if (timeInMins >= 12 * 60 + 25) pastPeriodToday = 5;
        else if (timeInMins >= 11 * 60 + 35) pastPeriodToday = 4;
        else if (timeInMins >= 10 * 60 + 25) pastPeriodToday = 3;
        else if (timeInMins >= 9 * 60 + 35) pastPeriodToday = 2;
        else if (timeInMins >= 8 * 60 + 40) pastPeriodToday = 1;

        const holidaySet = new Set(holidaysString ? (typeof holidaysString === 'string' ? JSON.parse(holidaysString) : holidaysString) : []);
        let totalValidDays = 0;
        let totalValidPeriodsUpToNow = 0;
        
        let curr = new Date(startObj);
        while (curr <= endObj) {
            const cy = curr.getFullYear();
            const cm = String(curr.getMonth() + 1).padStart(2, '0');
            const cd = String(curr.getDate()).padStart(2, '0');
            const cDateStr = `${cy}-${cm}-${cd}`;
            
            if (curr.getDay() !== 0 && !holidaySet.has(cDateStr)) {
                totalValidDays++;
                
                // Add up periods that have actually elapsed
                if (curr < todayObj) {
                    totalValidPeriodsUpToNow += 7;
                } else if (curr.getTime() === todayObj.getTime()) {
                    totalValidPeriodsUpToNow += pastPeriodToday;
                }
            }
            curr.setDate(curr.getDate() + 1);
        }

        // Dynamically calculate the Absents!
        // Absents = Total Elapsed Valid Periods - (Present + OD)
        let a = Math.max(0, totalValidPeriodsUpToNow - (p + o));

        const totalConfiguredPeriods = totalValidDays * 7;
        
        // 2. Calculate percentage: (Total Configured - Absent) / Total Configured
        let percentage = "100.00";
        if (totalConfiguredPeriods > 0) {
            const presentEquivalent = totalConfiguredPeriods - a; // Subtract Absents
            percentage = ((presentEquivalent / totalConfiguredPeriods) * 100).toFixed(2);
            
            // Safety cap bounding
            if (parseFloat(percentage) > 100) percentage = "100.00";
            if (parseFloat(percentage) < 0) percentage = "0.00";
        }

        res.json({ 
            present: p, 
            absent: a, 
            od: o, 
            percentage: percentage
        });
    } catch (error) {
        console.error("Summary Fetch Error:", error);
        res.status(500).json({ error: "Failed to load summary statistics." });
    }
});

/**
 * Scheduled CRON Job Controller
 * Fired automatically at the end of every period to mark absent students.
 * * @param {Number} period_number - The period that just ended
 */
const markAbsentJob = async (period_number) => {
    try {
        // ====================================================================
        // FIX: EXACT IST TIMEZONE CALCULATION
        // ====================================================================
        const now = new Date();
        const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
        const formatter = new Intl.DateTimeFormat('en-US', options);
        const parts = formatter.formatToParts(now);
        const dateMap = {};
        parts.forEach(p => dateMap[p.type] = p.value);
        const todayStr = `${dateMap.year}-${dateMap.month}-${dateMap.day}`;
        // ====================================================================
        
        const semConfig = await getActiveSemester();

        // Ensure Sunday (0) logic is properly caught via JS Date object locked to IST
        const dayOfWeek = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })).getDay();

        // Skip script on Sundays or declared holidays
        if (dayOfWeek === 0 || (semConfig && semConfig.holidays && semConfig.holidays.includes(todayStr))) {
            return;
        }

        const [students] = await pool.query('SELECT roll_number FROM students');
        
        // Loop through all active students to evaluate missing attendance
        for (const student of students) {
            const [existing] = await pool.query(
                `SELECT status FROM attendance WHERE roll_number = ? AND marked_date = ? AND period_number = ?`,
                [student.roll_number, todayStr, period_number]
            );

            // Since NM isn't pre-populated, an empty record means they missed the period
            if (existing.length === 0 || existing[0].status === 'NM') {
                // DISABLED ACTIVE INSERTION TO PREVENT DATABASE FLOODING
                // The architecture now relies on the GET /summary and GET /detail
                // routes to generate these missing records automatically.
                /*
                await pool.query(
                    `INSERT INTO attendance (roll_number, marked_date, period_number, status, semester, academic_year, marked_at, confidence_score)
                     VALUES (?, ?, ?, 'ABSENT', ?, ?, NOW(), 0.0)
                     ON DUPLICATE KEY UPDATE status = 'ABSENT', marked_at = NOW()`,
                    [student.roll_number, todayStr, period_number, semConfig.semester_name, semConfig.academic_year]
                );
                */
            }
        }
        console.log(`[CRON] Period ${period_number} evaluated. Missing scans dynamically assigned as ABSENT.`);
    } catch (error) {
        console.error(`[CRON] Critical Error marking absents for Period ${period_number}:`, error);
    }
};

module.exports = { attendanceRouter, configRouter, markAbsentJob };