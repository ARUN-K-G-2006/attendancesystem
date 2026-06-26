import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Search, ArrowLeft, CalendarDays, X, Plus, Trash2 } from 'lucide-react';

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

const formatDDMMYYYY = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}-${month}-${year}`;
};

const StudentLedger = () => {
    const [students, setStudents] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [activeSemNumber, setActiveSemNumber] = useState('1');
    const [editConfig, setEditConfig] = useState({ startDate: '', endDate: '', holidays: [] });
    const [newHoliday, setNewHoliday] = useState('');
    
    const navigate = useNavigate();

    // LOGIC FIX 1: Strictly bind to the formatted string to bypass JS Date object timezone shifting
    const fetchSpecificSemester = async (num) => {
        try {
            const response = await axios.get(`http://localhost:5000/api/config/semester/${num}`);
            if (response.data && response.data.formatted_start) {
                // We directly use formatted_start and formatted_end mapped from MySQL DATE_FORMAT
                setEditConfig({
                    startDate: response.data.formatted_start,
                    endDate: response.data.formatted_end,
                    holidays: response.data.holidays || []
                });
            } else {
                setEditConfig({ startDate: '', endDate: '', holidays: [] }); // Blank out if it's new
            }
        } catch (error) {
            console.error("Could not load backend semester config", error);
        }
    };

    useEffect(() => {
        fetchSpecificSemester('1'); // Load semester 1 on initial boot
        
        // DYNAMIC SYNC UPDATE: Fetch actual database records so new/deleted students map instantly
        const loadStudents = async () => {
            try {
                const response = await axios.get('http://localhost:5000/api/students');
                if (response.data && response.data.success) {
                    const dynamicData = response.data.students.map(s => ({
                        roll_no: s.roll_number,
                        name: s.full_name,
                        photoUrl: `/registered_students/${s.roll_number.replace('24EC', '')}.png`
                    }));
                    setStudents(dynamicData);
                }
            } catch (error) {
                console.error("Database fetch failed, falling back to static manifest.", error);
                // Fallback to static manifest to ensure UI never breaks
                const fallbackData = Object.keys(studentManifest).map(roll => ({
                    roll_no: roll, 
                    name: studentManifest[roll], 
                    photoUrl: `/registered_students/${roll.replace('24EC', '')}.png`
                }));
                setStudents(fallbackData);
            }
        };
        
        loadStudents();
    }, []);

    const handleSemChange = (e) => {
        const val = e.target.value;
        setActiveSemNumber(val);
        fetchSpecificSemester(val);
    };

    const openConfigModal = () => setIsModalOpen(true);

    const handleAddHoliday = (e) => {
        e.preventDefault();
        if (newHoliday && !editConfig.holidays.includes(newHoliday)) {
            setEditConfig({ ...editConfig, holidays: [...editConfig.holidays, newHoliday].sort() });
            setNewHoliday('');
        }
    };

    const removeHoliday = (dateToRemove) => {
        setEditConfig({ ...editConfig, holidays: editConfig.holidays.filter(d => d !== dateToRemove) });
    };

    const saveConfig = async () => {
        try {
            await axios.post('http://localhost:5000/api/config/semester', {
                semesterNum: activeSemNumber,
                startDate: editConfig.startDate,
                endDate: editConfig.endDate,
                holidays: editConfig.holidays
            });
            setIsModalOpen(false);
        } catch (error) {
            alert("Database Error: Failed to synchronize dates.");
        }
    };

    const filtered = students.filter(s => 
        s.roll_no.toLowerCase().includes(searchTerm.toLowerCase()) || 
        s.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="p-8 bg-slate-50 min-h-screen font-sans">
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl p-7 w-full max-w-md shadow-2xl flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
                            <h2 className="text-xl font-extrabold text-slate-800">Academic Setup</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-rose-500"><X size={24}/></button>
                        </div>
                        
                        <div className="space-y-5 overflow-y-auto pr-2 flex-grow">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Select Semester to Edit/View</label>
                                <select 
                                    className="w-full p-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-slate-700" 
                                    value={activeSemNumber} 
                                    onChange={handleSemChange}
                                >
                                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                                </select>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Start Date</label>
                                    <input type="date" className="w-full p-3 border border-slate-200 rounded-xl outline-none font-medium text-slate-700 text-sm" value={editConfig.startDate} onChange={e => setEditConfig({...editConfig, startDate: e.target.value})} />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">End Date</label>
                                    <input type="date" className="w-full p-3 border border-slate-200 rounded-xl outline-none font-medium text-slate-700 text-sm" value={editConfig.endDate} onChange={e => setEditConfig({...editConfig, endDate: e.target.value})} />
                                </div>
                            </div>

                            <div className="pt-4 border-t border-slate-100">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Global Holidays</label>
                                <form onSubmit={handleAddHoliday} className="flex gap-2 mb-3">
                                    <input type="date" className="flex-grow p-2.5 border border-slate-200 rounded-lg text-sm outline-none focus:border-blue-500" value={newHoliday} onChange={e => setNewHoliday(e.target.value)} />
                                    <button type="submit" className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2.5 rounded-lg flex items-center font-bold text-sm transition"><Plus size={16} className="mr-1" /> Add</button>
                                </form>
                                <div className="space-y-2 max-h-32 overflow-y-auto">
                                    {editConfig.holidays.length === 0 && <p className="text-xs text-slate-400 italic">No holidays added.</p>}
                                    {editConfig.holidays.map(date => (
                                        <div key={date} className="flex justify-between items-center bg-rose-50 border border-rose-100 p-2 rounded-lg text-sm font-semibold text-rose-800">
                                            <span>{formatDDMMYYYY(date)}</span>
                                            <button onClick={() => removeHoliday(date)} className="text-rose-400 hover:text-rose-600"><Trash2 size={16}/></button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 mt-2 border-t border-slate-100">
                            <button onClick={saveConfig} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-md">
                                Save Sem {activeSemNumber} Configuration
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <header className="mb-8">
                <button onClick={() => navigate('/dashboard')} className="flex items-center text-blue-600 hover:text-blue-800 font-bold mb-5 transition text-sm">
                    <ArrowLeft size={16} className="mr-1.5"/> Back to Dashboard
                </button>
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div>
                        <h1 className="text-4xl font-black text-slate-800 tracking-tight">Student Ledger</h1>
                        <p className="text-slate-500 font-medium mt-1">ECE Department • 2024 Batch</p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
                        <div className="relative w-full sm:w-72">
                            <input type="text" placeholder="Search Roll No or Name..." className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-700" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                            <Search className="absolute left-3.5 top-4 text-slate-400" size={20}/>
                        </div>
                        <button onClick={openConfigModal} className="flex items-center justify-center px-6 py-3.5 bg-white border border-slate-200 shadow-sm hover:border-blue-300 rounded-xl font-bold text-slate-700 hover:text-blue-700 transition">
                            <CalendarDays className="mr-2.5 text-blue-500" size={20} /> Configure Sem Dates
                        </button>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
                {filtered.map((s) => (
                    <div key={s.roll_no} onClick={() => navigate(`/attendance/${s.roll_no}`)} className="p-6 bg-white rounded-2xl shadow-sm border border-slate-200 cursor-pointer hover:-translate-y-1 hover:shadow-lg transition-all duration-200">
                        <div className="w-20 h-20 rounded-full mx-auto mb-4 overflow-hidden border-4 border-slate-50 shadow-sm">
                            <img src={s.photoUrl} alt={s.name} className="w-full h-full object-cover" onError={(e) => { e.target.style.display='none'; }} />
                        </div>
                        <h3 className="font-extrabold text-slate-800 text-sm text-center truncate">{s.name}</h3>
                        <p className="text-xs text-slate-500 text-center font-mono mt-1.5">{s.roll_no}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StudentLedger;