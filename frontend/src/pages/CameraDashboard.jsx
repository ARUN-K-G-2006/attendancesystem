import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, UserPlus, LogOut, Radar, Check, Edit3, Trash2, AlertTriangle, Clock } from 'lucide-react';

const CameraDashboard = () => {
    const navigate = useNavigate();
    const [liveState, setLiveState] = useState({ status: 'SCANNING', data: null });
    
    // PHASE 4: New state for Python AI status caching (Duplicate / Outside Hours)
    const [aiStatus, setAiStatus] = useState({ type: 'IDLE', message: '' });

    // NEW: Stability Key to auto-retry the ESP32-CAM video stream if it disconnects
    const [streamKey, setStreamKey] = useState(Date.now());
    
    // This derived boolean controls the UI display based on server state
    const isShowingResult = liveState.status !== 'SCANNING';

    // Polling Mechanism - Continuous polling to keep UI synced with the Node server
    useEffect(() => {
        const pollInterval = setInterval(async () => {
            try {
                const response = await axios.get('http://localhost:5000/api/live-state');
                // We update the state directly from the server. 
                // The server manages the timeout/reset logic, so the UI is always perfectly synced.
                setLiveState(response.data);
            } catch (error) {
                console.error("Polling error:", error);
            }
        }, 500);

        return () => clearInterval(pollInterval);
    }, []); 

    // PHASE 4: AI Engine Polling Mechanism - Checks status.json every 2 seconds
    useEffect(() => {
        const aiPollInterval = setInterval(async () => {
            try {
                const response = await axios.get('http://localhost:5001/api/status');
                setAiStatus(response.data);
            } catch (error) {
                // Silently handle to prevent console spam if Python service restarts
            }
        }, 2000);

        return () => clearInterval(aiPollInterval);
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            {/* Top Navbar */}
            <header className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center shadow-sm">
                <div>
                    <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">Camera Dashboard</h1>
                    <p className="text-sm font-medium text-slate-500">Live AI Recognition Hub</p>
                </div>
                {/* MOVED LOGOUT BUTTON HERE, REMOVED SYSTEM ONLINE */}
                <div className="flex items-center gap-3">
                    <button onClick={() => navigate('/')} className="flex items-center px-5 py-2.5 bg-rose-50 border border-rose-100 hover:border-rose-300 rounded-xl font-bold text-rose-600 hover:text-rose-700 transition text-sm shadow-sm">
                        <LogOut size={18} className="mr-2" /> Logout
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-grow flex p-8 gap-8 max-w-[1600px] mx-auto w-full h-[calc(100vh-140px)]">
                
                {/* Left: Camera Feed (60%) */}
                <div className="w-[60%] bg-[#0F172A] rounded-2xl overflow-hidden relative shadow-xl border border-slate-200 flex flex-col">
                    <div className={`absolute inset-0 border-4 pointer-events-none z-10 transition-colors duration-300 ${isShowingResult ? (liveState.status === 'KNOWN' ? 'border-emerald-500' : 'border-rose-500') : 'border-blue-500/50 animate-pulse'}`}></div>
                    
                    <img 
                        key={streamKey}
                        src="http://localhost:5001/video_feed" 
                        alt="Live AI Stream" 
                        className="w-full h-full object-cover"
                        onError={(e) => { 
                            // AUTO-RECONNECT LOGIC: 
                            // If stream drops, increment the key to force a React re-render of the img tag
                            setTimeout(() => setStreamKey(Date.now()), 2000);
                        }}
                    />
                    
                    <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-4 py-2 rounded-lg border border-white/10 z-20">
                        <p className="text-white font-mono text-sm tracking-wider font-bold flex items-center">
                            ESP32-CAM STREAM <span className="ml-3 text-emerald-400">STATUS: LIVE</span>
                        </p>
                    </div>
                </div>

                {/* Right: Dynamic Info Panel (40%) */}
                <div className="w-[40%] bg-white rounded-2xl shadow-sm border border-slate-200 p-8 flex flex-col justify-center relative overflow-hidden">
                    
                    {/* PHASE 4: OUTSIDE HOURS BANNER */}
                    {aiStatus.type === 'OUTSIDE_HOURS' && (
                        <div className="absolute top-0 left-0 right-0 bg-slate-100 border-b border-slate-200 p-4 text-center z-50 animate-in slide-in-from-top flex items-center justify-center text-slate-600 font-bold text-sm shadow-sm">
                            <Clock size={18} className="mr-2 text-slate-500" />
                            {aiStatus.message || "🕐 Outside School Hours or Break — Attendance Marking is Paused"}
                        </div>
                    )}

                    {/* PHASE 4: DUPLICATE WARNING BANNER */}
                    {aiStatus.type === 'DUPLICATE' && (
                        <div className="absolute top-0 left-0 right-0 bg-amber-50 border-b border-amber-200 p-4 z-50 animate-in slide-in-from-top flex items-start text-amber-800 shadow-sm">
                            <AlertTriangle size={20} className="mr-3 flex-shrink-0 mt-0.5 text-amber-600" />
                            <div>
                                <p className="font-bold uppercase tracking-wide text-sm text-amber-900">Duplicate Entry</p>
                                <p className="text-sm font-medium mt-1">{aiStatus.message}</p>
                            </div>
                        </div>
                    )}

                    {/* ==================================================================== */}
                    {/* NEW ANTI-SPOOFING: LBP TEXTURE WARNING BANNER */}
                    {/* ==================================================================== */}
                    {aiStatus.type === 'SPOOF_WARNING' && (
                        <div className="absolute top-0 left-0 right-0 bg-red-600 border-b-4 border-red-800 text-white p-5 z-50 animate-in slide-in-from-top flex items-center shadow-md">
                            <svg className="w-8 h-8 mr-4 animate-pulse text-red-200" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                            <div>
                                <p className="font-black uppercase tracking-wider text-lg text-white">SPOOFING DETECTED</p>
                                <p className="text-sm font-bold text-red-100 mt-0.5">ATTENDANCE NOT MARKED</p>
                            </div>
                        </div>
                    )}
                    {/* ==================================================================== */}

                    {/* STATE 1: SCANNING */}
                    {!isShowingResult && (
                        <div className="text-center flex flex-col items-center mt-4">
                            <div className="w-24 h-24 bg-blue-50 rounded-full flex items-center justify-center mb-6 border-4 border-blue-100">
                                <Radar size={40} className="text-blue-500 animate-[spin_3s_linear_infinite]" />
                            </div>
                            <h2 className="text-2xl font-black text-[#0F172A]">Scanning for faces...</h2>
                            <p className="text-slate-500 mt-2 font-medium">Please stand directly in front of the camera.</p>
                        </div>
                    )}

                    {/* STATE 2: KNOWN FACE */}
                    {isShowingResult && liveState.status === 'KNOWN' && liveState.data && (
                        <div className="animate-in fade-in zoom-in duration-300 mt-4">
                            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl mb-6 text-center font-bold flex items-center justify-center">
                                <Check size={20} className="mr-2" /> Attendance Marked Successfully
                            </div>
                            
                            <div className="flex flex-col items-center">
                                <div className="w-32 h-32 rounded-full border-4 border-slate-100 shadow-md overflow-hidden mb-5">
                                    <img 
                                        src={`/registered_students/${liveState.data.roll_number.replace('24EC', '')}.png`} 
                                        alt="Profile" 
                                        className="w-full h-full object-cover" 
                                        data-tried="false"
                                        onError={(e) => { 
                                            if (e.target.dataset.tried === "true") {
                                                // Matches the Emerald green success theme
                                                e.target.src = `https://ui-avatars.com/api/?name=${liveState.data.full_name}&background=dcfce3&color=166534`;
                                            } else {
                                                e.target.dataset.tried = "true";
                                                // Fallback attempt for Windows uppercase extensions
                                                e.target.src = `/registered_students/${liveState.data.roll_number.replace('24EC', '')}.PNG`;
                                            }
                                        }}
                                    />
                                </div>
                                <h2 className="text-3xl font-black text-[#0F172A] uppercase text-center">{liveState.data.full_name}</h2>
                                <p className="text-slate-500 font-mono text-lg mt-1 mb-6">{liveState.data.roll_number}</p>
                                
                                <div className="w-full grid grid-cols-2 gap-4">
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Department</p>
                                        <p className="font-bold text-[#0F172A]">{liveState.data.department} - {liveState.data.class} {liveState.data.section}</p>
                                    </div>
                                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                        <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Time & Period</p>
                                        <p className="font-bold text-[#0F172A]">P{liveState.data.period} • {liveState.data.time_marked}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* STATE 3: UNKNOWN FACE */}
                    {isShowingResult && liveState.status === 'UNKNOWN' && (
                        <div className="animate-in fade-in zoom-in duration-300 flex flex-col items-center text-center mt-4">
                            <div className="w-24 h-24 bg-rose-50 rounded-full flex items-center justify-center mb-6 border-4 border-rose-100">
                                <span className="text-4xl text-rose-600 font-black">!</span>
                            </div>
                            <h2 className="text-3xl font-black text-rose-600 mb-2">FACE NOT REGISTERED</h2>
                            <p className="text-slate-1000 font-medium mb-8">PLEASE REGISTER TO SCAN THE FACE</p>
                            
                            <button 
                                onClick={() => navigate('/register')} 
                                className="w-full bg-[#3B82F6] hover:bg-blue-600 text-white font-bold py-4 rounded-xl transition shadow-md flex items-center justify-center mb-3"
                            >
                                <UserPlus size={20} className="mr-2" /> Register New Student
                            </button>
                        </div>
                    )}
                </div>
            </main>

            {/* Bottom Action Bar */}
            <footer className="bg-white border-t border-slate-200 p-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="max-w-[1600px] mx-auto flex justify-center gap-4">
                    <button onClick={() => navigate('/ledger')} className="flex items-center px-5 py-3 bg-slate-50 border border-slate-200 hover:border-[#3B82F6] rounded-xl font-bold text-slate-600 hover:text-[#3B82F6] transition text-sm">
                        <Users size={18} className="mr-2" /> Student Ledger
                    </button>
                    <button onClick={() => navigate('/register')} className="flex items-center px-5 py-3 bg-slate-50 border border-slate-200 hover:border-emerald-500 rounded-xl font-bold text-slate-600 hover:text-emerald-600 transition text-sm">
                        <UserPlus size={18} className="mr-2" /> Add Student
                    </button>
                    <button onClick={() => navigate('/modify')} className="flex items-center px-5 py-3 bg-slate-50 border border-slate-200 hover:border-amber-500 rounded-xl font-bold text-slate-600 hover:text-amber-600 transition text-sm">
                        <Edit3 size={18} className="mr-2" /> Modify Records
                    </button>
                    <button onClick={() => navigate('/remove')} className="flex items-center px-5 py-3 bg-slate-50 border border-slate-200 hover:border-rose-500 rounded-xl font-bold text-slate-600 hover:text-rose-600 transition text-sm">
                        <Trash2 size={18} className="mr-2" /> Remove Student
                    </button>
                </div>
            </footer>
        </div>
    );
};

export default CameraDashboard;