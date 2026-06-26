import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, Clock } from 'lucide-react';
import axios from 'axios';

/**
 * STUDENT MANIFEST
 * Hardcoded registry of all 2024 ECE Batch students.
 * Ensures the UI always has access to full names regardless of DB state.
 */
const studentManifest = {
    "24EC001": "ABHINAV K", "24EC002": "ABHIRAKSHA M", "24EC003": "AJAY KUMAR R", "24EC004": "AKARSON S",
    "24EC005": "AKASH V", "24EC006": "AKSHAYA K", "24EC007": "AKSHAYA M", "24EC008": "AMALA ALLSON N",
    "24EC009": "AMUTHA BHARATHI A", "24EC010": "ANANDH RAM M", "24EC011": "ANUJA T", "24EC012": "ARAVINDHAN S",
    "24EC013": "ARJUNAN J", "24EC014": "ARUN K G", "24EC015": "ARUN KUMAR P", "24EC016": "ARURAN J",
    "24EC017": "ASHWANTH S", "24EC018": "ASHWIN R", "24EC019": "ASVITHA M S", "24EC020": "BALAMURUGAN S",
    "24EC021": "BALASRISABHARI B", "24EC022": "BARATH M", "24EC023": "BAVITHRAN N", "24EC024": "BHARATHRAAM M",
    "24EC025": "BHUVANSREE B", "24EC026": "BRIDLEEN P", "24EC027": "CHANDRU J", "24EC028": "CHRISTY RUTH LALITHA",
    "24EC029": "DANILA SELENE S", "24EC030": "DARSHNA K", "24EC031": "DEEPAN VENKATESH B", "24EC032": "DEETHYA S L",
    "24EC033": "DHARSHANA K", "24EC034": "DHARSHINI C", "24EC035": "DHARSHINI D", "24EC036": "DHARUNAADHITYA S T",
    "24EC037": "DHINESH B", "24EC038": "DHYAN SANTHOSH K", "24EC039": "DIVYA SHREE P", "24EC040": "DURAI NAMASIVAYAM",
    "24EC041": "GOKUL RAJA M", "24EC042": "GOWDAM M", "24EC043": "GOWTHAM ARUL I", "24EC044": "GURU ASHMITHA R",
    "24EC045": "GURUPRASATH R", "24EC046": "GURUPRASSANNA P", "24EC047": "HAANIYAA FAHEEMAA M T", "24EC048": "HARESWA PATRICK",
    "24EC049": "HARI PRAKASH S", "24EC050": "HARIHARAN V", "24EC051": "HARIHARASUDAN A M", "24EC052": "HARINI E",
    "24EC053": "HARINI M V", "24EC054": "HARIPRASATH P", "24EC055": "HARSHITH V", "24EC056": "HEMA VARSHINI G S",
    "24EC057": "JAI VISAK S", "24EC058": "JAIPRASANTH J S", "24EC059": "JAYASHRI S", "24EC060": "JEEVA SANJAY S V",
    "24EC061": "JENOFA M", "24EC062": "JEYASRI J", "24EC063": "JEYASURIYA J", "24EC064": "JOSHUA ISRAEL S",
    "24EC065": "KABILAN V", "24EC066": "KAMALESH M", "24EC067": "KARTHIBAN S T", "24EC068": "KARTHICK NAVEEN S",
    "24EC069": "KAVIN KUMAR G S", "24EC070": "KAVIN SAKTHI B", "24EC071": "KAVIN V", "24EC072": "KAVINRAJ S",
    "24EC073": "KEERTHIKA R", "24EC074": "KEERTHISREE M", "24EC075": "KIRUTHIC E T", "24EC076": "KRISHNA KAND S",
    "24EC077": "LAKSANA A", "24EC078": "LAVANYA S", "24EC079": "LIGITH S", "24EC080": "LOGADHARSHINI S",
    "24EC081": "LOGESH B", "24EC082": "LOGESHWARAN S", "24EC083": "MADHAN SEKAR", "24EC084": "MAHIMA S",
    "24EC085": "MANIMOZHI N", "24EC086": "MANOJ V", "24EC087": "MARIES HARI BOSE B", "24EC088": "MAYILPRIYAN S",
    "24EC089": "MEGAVARTHINI M", "24EC090": "MITHUN ROHITH S K", "24EC091": "MOHAMMED IRFAN M", "24EC092": "MONISHA T R",
    "24EC093": "MOONISH G", "24EC094": "MOTHISWAR P", "24EC095": "MOUNISH S", "24EC096": "MUHIL T A",
    "24EC097": "MUKILAN M", "24EC098": "NAATHIRA BEGUM A", "24EC099": "NADHIYA K", "24EC100": "NAGALAKSHMI A",
    "24EC101": "NAREN KISHORE R", "24EC102": "NAVODIT N", "24EC103": "NAVYA M", "24EC104": "NISHANTH J",
    "24EC105": "NITHILAN M S", "24EC106": "NITHISHWARAN S", "24EC107": "NIVASHINI S", "24EC108": "PAVITHRA S",
    "24EC109": "POOJA S", "24EC110": "PRABHANJAN K", "24EC111": "PRADISH V", "24EC112": "PRADISHA M S",
    "24EC113": "PRAGADHESWAR G", "24EC114": "PRAJEEN S", "24EC115": "PRAJEETHA PRABHA T", "24EC116": "PRAKATHEESH S",
    "24EC117": "PRANAV J", "24EC118": "PRASANNA S", "24EC119": "PRAVEEN K", "24EC120": "PRAVEEN KANTH P",
    "24EC121": "PRAVIN A", "24EC122": "PRAVIN ARUN R J", "24EC123": "PRIYAN U", "24EC124": "RAHUL JEYASANTH J",
    "24EC125": "RAJASREE M", "24EC126": "RAKESH R", "24EC127": "RAMYA R", "24EC128": "RITHIK VARSHAN A R",
    "24EC129": "ROOBAK S", "24EC130": "RUPESH NAWIN S", "24EC131": "SABAREESHWARAN B", "24EC132": "SAI NITHIN R",
    "24EC133": "SAI PRATHEEP D", "24EC134": "SAKTHI S M", "24EC135": "SAKTHI VARADARAJ S", "24EC136": "SAMRUTHA S D",
    "24EC137": "SANDHIYA A", "24EC138": "SANJANA JENNIE R", "24EC139": "SANJAY KUMAR S", "24EC141": "SANJITH S",
    "24EC142": "SANTHIYA K", "24EC143": "SANTHOS M", "24EC144": "SARAJWANTH M", "24EC145": "SARMITHAA A",
    "24EC146": "SARNIKA G A", "24EC147": "SARNITHA B", "24EC148": "SASHRIKA T S", "24EC149": "SASMITHA T",
    "24EC150": "SHAJID M", "24EC151": "SHARUK SULTHAN M", "24EC152": "SHAZIA FAHMEEDA S", "24EC153": "SHREYA R",
    "24EC154": "SOWBARNIKA M", "24EC155": "SRIDHAR E", "24EC156": "SRIDHARAN S", "24EC157": "SRIKARTHICK J C",
    "24EC158": "SRIKAVINESH M", "24EC159": "SRIRAM K", "24EC160": "SRIVARTHINI T", "24EC161": "SUBANESH S",
    "24EC162": "SUBHAM KUMAR BEHERA", "24EC163": "SUDEEP KRISHNA V", "24EC164": "SUDHARSAN S", "24EC165": "SUDHARSANA R",
    "24EC166": "SUJAN G H", "24EC167": "SUNDARA KANNAN S", "24EC168": "SURYA J", "24EC169": "SURYA PRASATH S",
    "24EC170": "TANIISH SUGUMAR", "24EC171": "TEJASHRI A", "24EC172": "THANUSH E", "24EC173": "THANYA V",
    "24EC174": "THIRANESH M", "24EC175": "THRISHNA M", "24EC176": "VAIJAYANTHI G S", "24EC177": "VAISHNAVI S",
    "24EC178": "VAITHILINGAM S", "24EC179": "VARSHINI M", "24EC180": "VASANTHRAJ S", "24EC181": "VEERAMANI K",
    "24EC182": "VETHAVARSHINI K", "24EC183": "VETRI S B", "24EC184": "VIDHURAN C", "24EC185": "VIGNESH S",
    "24EC186": "VINISH P", "24EC187": "VISAGAN G", "24EC188": "VISHAL S", "24EC189": "VISHNU M",
    "24EC301": "DHANESH G", "24EC302": "DHARANEESH M", "24EC303": "DIVIT R J", "24EC304": "GURUBARAN G K",
    "24EC305": "KISHORE M", "24EC306": "LOGESHWARAN K C", "24EC307": "MADHU SURYA R", "24EC308": "MIDHUN S",
    "24EC309": "MOHAMMED YOUNUSH M", "24EC310": "ROHITH SARAVANA S", "24EC311": "SANJAY G",
    "24EC312": "SHARVAJITH M B", "24EC313": "SUBASRI M", "24EC314": "VASANTHAKUMAR A", "24EC315": "VIBEN NOBAL P"
};

/**
 * ============================================================================
 * FIX: EXACT IST TIMEZONE LOCK FOR FRONTEND
 * ============================================================================
 * Helper function to extract a strict IST YYYY-MM-DD string from any date object.
 * This absolutely prevents the "Tomorrow" bug caused by local browser timezones
 * shifting UTC dates across the midnight boundary.
 */
const getISTDateString = (dateObj) => {
    const options = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
    const formatter = new Intl.DateTimeFormat('en-US', options);
    const parts = formatter.formatToParts(dateObj);
    const dMap = {};
    parts.forEach(p => dMap[p.type] = p.value);
    return `${dMap.year}-${dMap.month}-${dMap.day}`;
};

/**
 * Helper function to format strings cleanly into DD-MM-YYYY
 */
const formatDDMMYYYY = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`;
}

/**
 * Returns dynamic tailwind classes based on the provided status.
 * Unmarked or missing periods default to 'NM' styling cleanly.
 */
const getStatusUI = (status) => {
    if (status === 'PRESENT') return { label: 'P', classes: 'text-emerald-600 hover:bg-emerald-50' };
    if (status === 'ABSENT') return { label: 'A', classes: 'text-rose-600 hover:bg-rose-50' };
    if (status === 'OD') return { label: 'OD', classes: 'text-blue-700 hover:bg-blue-50' };
    return { label: 'NM', classes: 'text-slate-400 hover:bg-slate-100' };
};

/**
 * Main Component: StudentDetail
 * Renders the full attendance history, analytics, and manual edit tools.
 */
const StudentDetail = () => {
    const { roll_no } = useParams();
    const navigate = useNavigate();
    
    // Core state management
    const [selectedSem, setSelectedSem] = useState('2'); // DEFAULT TO 2 so it shows active data immediately
    const [activeSemInfo, setActiveSemInfo] = useState({ semester_number: '2', semester_name: 'Semester 2', academic_year: '' });
    
    // Ledger Grid Data Arrays
    const [attendanceTable, setAttendanceTable] = useState([]);
    const [absentiaHistory, setAbsentiaHistory] = useState([]);
    
    // Manual Edit Form State
    const [manualDate, setManualDate] = useState('');
    const [manualStatus, setManualStatus] = useState('PRESENT');
    const [selectedPeriods, setSelectedPeriods] = useState([]);
    const [formError, setFormError] = useState('');

    // Summary Analytics Data
    const [mysqlSummary, setMysqlSummary] = useState({ present: 0, absent: 0, od: 0, percentage: "100.00" });
    const [popoverCell, setPopoverCell] = useState(null);

    // ========================================================================
    // NEW DYNAMIC PROFILE FETCH LOGIC FOR ADDED STUDENTS
    // Falls back to static manifest safely to prevent UI breaking
    // ========================================================================
    const [studentName, setStudentName] = useState(studentManifest[roll_no] || "Loading Student...");
    const photoUrl = `/registered_students/${roll_no.replace('24EC', '')}.png`;

    useEffect(() => {
        const fetchDynamicProfile = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/students/${roll_no}`);
                if (res.data && res.data.success) {
                    setStudentName(res.data.student.full_name);
                }
            } catch (error) {
                // Fails silently; falls back to static manifest
                if (!studentManifest[roll_no]) setStudentName("Unknown Student");
            }
        };
        fetchDynamicProfile();
    }, [roll_no]);

    /**
     * DATABASE SYNC POLLING
     * Fetches current semester configuration, detailed logs, and summary percentage.
     */
    const fetchAttendanceData = useCallback(async () => {
        try {
            // Fetch configuration specifically for the selected semester
            const semRes = await axios.get(`http://localhost:5000/api/config/semester/${selectedSem}`);
            const activeSem = semRes.data;
            if (activeSem) setActiveSemInfo(activeSem);
            else return; 

            // ====================================================================
            // FIX: CACHE BUSTER ADDED (t=timestamp)
            // ====================================================================
            // By appending a high-resolution timestamp, we guarantee that the 
            // browser requests a *fresh* state from the server every 5 seconds,
            // bypassing any cached GET responses that were hiding the live AI data.
            const cacheBuster = new Date().getTime();
            
            const [sumRes, detRes] = await Promise.all([
                axios.get(`http://localhost:5000/api/attendance/${roll_no}/summary?sem=${selectedSem}&t=${cacheBuster}`),
                axios.get(`http://localhost:5000/api/attendance/${roll_no}/detail?sem=${selectedSem}&t=${cacheBuster}`)
            ]);

            setMysqlSummary(sumRes.data);
            const records = detRes.data;

            // Group flattened database rows cleanly by Date and Period
            const recordMap = {};
            records.forEach(r => {
                // Safely extract the raw YYYY-MM-DD string exactly as formatted by the backend.
                // Replaced the risky toISOString() with our new bulletproof IST helper.
                let dateOnly = "";
                if (typeof r.marked_date === 'string') {
                    dateOnly = r.marked_date.substring(0, 10);
                } else {
                    dateOnly = getISTDateString(new Date(r.marked_date));
                }
                    
                if (!recordMap[dateOnly]) recordMap[dateOnly] = {};
                recordMap[dateOnly][r.period_number] = { status: r.status };
            });

            if (activeSem.start_date && activeSem.end_date) {
                let generatedTable = [];
                let absHistoryTemp = [];
                
                // Safely use explicit formatted_start bound from the backend to avoid shifting
                const startDStr = activeSem.formatted_start || activeSem.start_date.split('T')[0];
                const endDStr = activeSem.formatted_end || activeSem.end_date.split('T')[0];

                const startObj = new Date(startDStr + 'T00:00:00');
                const endObj = new Date(endDStr + 'T00:00:00');
                let curr = new Date(startObj);
                
                const holidaySet = new Set(activeSem.holidays || []);
                
                // ====================================================================
                // UI DYNAMIC ABSENT GENERATOR (IST TIME CALCULATION)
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
                if (timeInMins >= 16 * 60 + 10) pastPeriodToday = 7;
                else if (timeInMins >= 15 * 60 + 20) pastPeriodToday = 6;
                else if (timeInMins >= 14 * 60 + 20) pastPeriodToday = 5;
                else if (timeInMins >= 12 * 60 + 25) pastPeriodToday = 4;
                else if (timeInMins >= 11 * 60 + 35) pastPeriodToday = 3;
                else if (timeInMins >= 10 * 60 + 25) pastPeriodToday = 2;
                else if (timeInMins >= 9 * 60 + 35) pastPeriodToday = 1;
                // ====================================================================

                // Build the comprehensive UI Grid matching the defined school days
                while (curr <= endObj) {
                    const y = curr.getFullYear();
                    const m = String(curr.getMonth() + 1).padStart(2, '0');
                    const d = String(curr.getDate()).padStart(2, '0');
                    const dateStr = `${y}-${m}-${d}`;
                    
                    // Render row only if it's not a Sunday and not a global holiday
                    if (curr.getDay() !== 0 && !holidaySet.has(dateStr)) { 
                        let dayPeriods = [];
                        let absentHours = [];
                        
                        // Loop through all 7 periods
                        for (let p = 1; p <= 7; p++) {
                            // 1. Check if the DB has a verified PRESENT or OD record
                            if (recordMap[dateStr] && recordMap[dateStr][p] && recordMap[dateStr][p].status !== '') {
                                const stat = recordMap[dateStr][p].status;
                                dayPeriods.push(stat);
                                if (stat === 'ABSENT') absentHours.push(p); // Catch backend injected absents just in case
                            } else {
                                // 2. NO RECORD FOUND. The UI dynamically evaluates the time to inject ABSENT!
                                let isPast = false;
                                if (dateStr < todayStr) {
                                    isPast = true; // The whole day is in the past
                                } else if (dateStr === todayStr && p <= pastPeriodToday) {
                                    isPast = true; // This specific period today is in the past
                                }

                                if (isPast) {
                                    dayPeriods.push('ABSENT');
                                    absentHours.push(p);
                                } else {
                                    dayPeriods.push('NM');
                                }
                            }
                        }

                        // Populate Absentia Side Panel
                        if (absentHours.length > 0) {
                            absHistoryTemp.push({
                                date: formatDDMMYYYY(dateStr),
                                hours: absentHours.join(',')
                            });
                        }

                        // Push formulated row to the active table state
                        generatedTable.push({
                            rawDate: dateStr,
                            displayDate: formatDDMMYYYY(dateStr),
                            dayName: curr.toLocaleDateString('en-US', { weekday: 'short' }),
                            periods: dayPeriods
                        });
                    }
                    curr.setDate(curr.getDate() + 1);
                }
                
                // Finalize States
                setAttendanceTable(generatedTable);
                setAbsentiaHistory(absHistoryTemp);
            }
        } catch (error) {
            console.error("Failed to fetch MySQL attendance data:", error);
        }
    }, [roll_no, selectedSem]);

    // Initialize Auto-Sync Polling Interval
    useEffect(() => {
        fetchAttendanceData();
        // Sync data every 5 seconds to provide realtime updates from the AI Scanner
        const autoSync = setInterval(fetchAttendanceData, 5000); 
        return () => clearInterval(autoSync);
    }, [fetchAttendanceData]);

    /**
     * Calculates Popover Position dynamically
     * Opens quick-edit UI when a specific grid cell is clicked
     */
    const triggerCellPopover = (e, row, idx) => {
        e.preventDefault();
        e.stopPropagation();
        
        // ====================================================================
        // LOGIC FIX: FUTURE DATE LOCK FOR POPOVER
        // Block popover from opening if the user clicks a row in the future.
        // ====================================================================
        const currentISTDateStr = getISTDateString(new Date());
        if (row.rawDate > currentISTDateStr) {
            return; // Silently abort
        }
        
        const rect = e.target.getBoundingClientRect();
        setPopoverCell({
            date: row.rawDate,
            period: idx + 1,
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY
        });
    };

    /**
     * Sends manual cell updates directly to the backend upsert router
     */
    const submitCellUpdate = async (newStatus) => {
        if (!popoverCell) return;
        try {
            await axios.put(`http://localhost:5000/api/attendance/upsert`, { 
                roll_number: roll_no,
                marked_date: popoverCell.date,
                period_number: popoverCell.period,
                status: newStatus,
                semester: activeSemInfo.semester_name,
                academic_year: activeSemInfo.academic_year
            });
            setPopoverCell(null);
            fetchAttendanceData();
        } catch (error) {
            console.error("Failed to update cell:", error);
            alert("Database Error: " + (error.response?.data?.error || "Unable to update record."));
        }
    };

    /**
     * Handles bulk manual entry submissions via the top form bar
     */
    const handleManualEntry = async (e) => {
        e.preventDefault();
        setFormError('');
        
        if (!manualDate) { setFormError("Select a date."); return; }
        if (selectedPeriods.length === 0) { setFormError("Select at least one period."); return; }

        // ====================================================================
        // LOGIC FIX: FUTURE DATE LOCK FOR MANUAL BAR
        // Throw an error if the admin selects a date greater than today.
        // ====================================================================
        const currentISTDateStr = getISTDateString(new Date());
        if (manualDate > currentISTDateStr) {
            setFormError("Future dates are locked. You cannot mark attendance for tomorrow or beyond.");
            return;
        }

        try {
            for (const p of selectedPeriods) {
                await axios.put(`http://localhost:5000/api/attendance/upsert`, {
                    roll_number: roll_no,
                    marked_date: manualDate,
                    period_number: p,
                    status: manualStatus,
                    semester: activeSemInfo.semester_name,
                    academic_year: activeSemInfo.academic_year
                });
            }
            setSelectedPeriods([]);
            fetchAttendanceData();
        } catch (error) {
            setFormError(error.response?.data?.error || "Server error executing manual override.");
        }
    };

    // Calculate dynamic UI coloring for attendance bounds
    const pct = parseFloat(mysqlSummary.percentage || "100.00");
    let pctColor = "text-emerald-600";
    if (pct < 75) pctColor = "text-rose-600";

    return (
        <div className="max-w-[1400px] mx-auto p-4 sm:p-8 bg-slate-50 min-h-screen font-sans relative">
            
            {/* Overlay Grid Edit Popover */}
            {popoverCell && (
                <div 
                    className="absolute bg-white border border-slate-200 shadow-xl rounded-xl z-50 p-2 flex flex-col gap-1 w-40 animate-in zoom-in-95 duration-150"
                    style={{ top: popoverCell.y + 10, left: popoverCell.x - 50 }}
                >
                    <div className="text-[10px] font-bold text-slate-400 mb-1 text-center border-b pb-1 uppercase tracking-wider">UPDATE RECORD</div>
                    <button onClick={() => submitCellUpdate('PRESENT')} className="text-sm font-bold text-emerald-600 hover:bg-emerald-50 py-1.5 rounded transition-colors text-left px-2">Mark Present (P)</button>
                    <button onClick={() => submitCellUpdate('ABSENT')} className="text-sm font-bold text-rose-600 hover:bg-rose-50 py-1.5 rounded transition-colors text-left px-2">Mark Absent (A)</button>
                    <button onClick={() => submitCellUpdate('OD')} className="text-sm font-bold text-blue-600 hover:bg-blue-50 py-1.5 rounded transition-colors text-left px-2">Mark On Duty (OD)</button>
                    <button onClick={() => submitCellUpdate('NM')} className="text-sm font-bold text-slate-500 hover:bg-slate-50 py-1.5 rounded transition-colors text-left px-2 border-t mt-0.5">Reset to (NM)</button>
                    <button onClick={() => setPopoverCell(null)} className="text-xs font-bold text-slate-400 hover:bg-slate-50 py-1.5 mt-1 rounded border border-slate-100 transition-colors">Cancel</button>
                </div>
            )}

            <button onClick={() => navigate('/ledger')} className="flex items-center text-blue-600 hover:text-blue-800 font-bold mb-6 transition text-sm">
                <ArrowLeft size={16} className="mr-1.5"/> Back
            </button>
            
            {/* Top Profile & Statistics Dashboard Container */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sm:p-8 mb-6 flex flex-col xl:flex-row justify-between items-center gap-6">
                
                <div className="flex items-center space-x-6 w-full xl:w-1/2">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full border-4 border-slate-100 shadow-sm overflow-hidden flex-shrink-0">
                        <img 
                            src={photoUrl} 
                            alt={studentName} 
                            className="w-full h-full object-cover" 
                            onError={(e) => e.target.style.display='none'} 
                        />
                    </div>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight leading-tight uppercase">{studentName}</h1>
                        <p className="text-slate-500 font-mono text-base mt-1 mb-2">{roll_no} • 2024 ECE Batch</p>
                        
                        <span className="inline-flex items-center bg-blue-50 text-blue-700 border border-blue-200 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider mt-1">
                            Semester
                            <select 
                                value={selectedSem} 
                                onChange={e => setSelectedSem(e.target.value)} 
                                className="ml-1.5 mr-1.5 bg-transparent border-b-2 border-blue-300 outline-none cursor-pointer text-blue-800 hover:border-blue-600 transition-colors"
                            >
                                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            • {activeSemInfo.academic_year || 'Active'}
                        </span>
                    </div>
                </div>
                
                <div className="flex flex-wrap justify-center gap-4">
                    <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl p-4 text-center min-w-[130px]">
                        <p className="text-[10px] font-black uppercase tracking-widest mb-1">Attendance</p>
                        <p className={`text-4xl font-black ${pctColor}`}>{pct}%</p>
                    </div>
                    <div className="bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl p-4 text-center min-w-[110px]">
                        <p className="text-[10px] font-black uppercase tracking-widest mb-1">Absent</p>
                        <p className="text-4xl font-black">{mysqlSummary.absent}</p>
                    </div>
                    <div className="bg-blue-50 border border-blue-100 text-blue-800 rounded-2xl p-4 text-center min-w-[110px]">
                        <p className="text-[10px] font-black uppercase tracking-widest mb-1">On Duty</p>
                        <p className="text-4xl font-black">{mysqlSummary.od}</p>
                    </div>
                </div>
            </div>

            {/* Manual Update Tool Form */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
                <h3 className="text-sm font-extrabold text-[#1e40af] uppercase tracking-wider mb-4">Manual Attendance Entry</h3>
                <form onSubmit={handleManualEntry} className="flex flex-wrap gap-4 items-end">
                    <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date</label>
                        <input 
                            type="date" 
                            value={manualDate} 
                            onChange={e => setManualDate(e.target.value)} 
                            className="p-2.5 rounded-xl border border-slate-200 outline-none text-sm font-bold text-slate-700" 
                        />
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Status</label>
                        <select 
                            value={manualStatus} 
                            onChange={e => setManualStatus(e.target.value)} 
                            className="p-2.5 rounded-xl border border-slate-200 outline-none text-sm font-bold text-slate-700"
                        >
                            <option value="PRESENT">Present (P)</option>
                            <option value="ABSENT">Absent (A)</option>
                            <option value="OD">On Duty (OD)</option>
                            <option value="NM">Not Marked (NM)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Periods</label>
                        <div className="flex gap-1.5 p-1 bg-slate-50 border border-slate-200 rounded-xl">
                            {[1, 2, 3, 4, 5, 6, 7].map(num => (
                                <button 
                                    key={num}
                                    type="button" 
                                    onClick={() => setSelectedPeriods(prev => prev.includes(num) ? prev.filter(p => p !== num) : [...prev, num])} 
                                    className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${selectedPeriods.includes(num) ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}
                                >
                                    P{num}
                                </button>
                            ))}
                        </div>
                    </div>
                    <button type="submit" className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition shadow-sm">
                        Update Record
                    </button>
                </form>
                {formError && <p className="mt-4 text-xs font-bold text-rose-600">{formError}</p>}
            </div>

            {/* Bottom Grid and History Columns */}
            <div className="flex flex-col lg:flex-row gap-6 items-start">
                
                {/* Main Interactive Attendance Grid */}
                <div className="w-full lg:w-2/3 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-[#E6F0FA] px-6 py-3.5 border-b border-[#D0E3F5] flex justify-between items-center">
                        <h2 className="text-sm font-bold text-[#1e40af]">Attendance Details</h2>
                    </div>
                    
                    <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                        <table className="min-w-full divide-y divide-slate-100">
                            <thead className="bg-white sticky top-0 shadow-sm z-10">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 w-[15%]">Date</th>
                                    <th className="px-2 py-3 text-left text-xs font-bold text-slate-500 w-[15%]">Day</th>
                                    {[1, 2, 3, 4, 5, 6, 7].map(p => <th key={p} className="px-2 py-3 text-center text-xs font-bold text-slate-500 w-[10%]">{p}</th>)}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {attendanceTable.map((row, i) => (
                                    <tr key={i} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-2 text-sm text-slate-700 font-medium whitespace-nowrap">{row.displayDate}</td>
                                        <td className="px-2 py-2 text-sm text-slate-400 font-bold uppercase">{row.dayName}</td>
                                        
                                        {row.periods.map((status, idx) => {
                                            const ui = getStatusUI(status);
                                            
                                            // ====================================================================
                                            // UI FIX: FUTURE DATE LOCK VISUALS
                                            // If the row's date is greater than today in IST, dim the cell and lock it.
                                            // ====================================================================
                                            const currentISTDateStr = getISTDateString(new Date());
                                            const isFutureDate = row.rawDate > currentISTDateStr;

                                            return (
                                                <td 
                                                    key={idx} 
                                                    onClick={(e) => {
                                                        if (!isFutureDate) {
                                                            triggerCellPopover(e, row, idx);
                                                        }
                                                    }}
                                                    className={`px-2 py-2 text-center text-sm font-black transition-colors ${
                                                        isFutureDate 
                                                            ? 'opacity-30 cursor-not-allowed bg-slate-50' 
                                                            : `cursor-pointer ${ui.classes}`
                                                    }`}
                                                >
                                                    {ui.label}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                
                {/* Secondary Absentia Log Panel */}
                <div className="w-full lg:w-1/3 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <div className="bg-[#E6F0FA] px-6 py-3.5 border-b border-[#D0E3F5]">
                        <h2 className="text-sm font-bold text-[#1e40af]">Absentia History</h2>
                    </div>
                    <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                        <table className="min-w-full divide-y divide-slate-100">
                            <thead className="bg-white sticky top-0 shadow-sm z-10">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-slate-500">Hours</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {absentiaHistory.map((rec, i) => (
                                    <tr key={i} className="hover:bg-slate-50">
                                        <td className="px-4 py-2 text-sm text-slate-700 font-medium">{rec.date}</td>
                                        <td className="px-4 py-2 text-sm font-black text-rose-600">{rec.hours}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentDetail;