import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Search, AlertCircle, Trash2, CheckCircle } from 'lucide-react';

const RemoveStudent = () => {
    const navigate = useNavigate();
    const [searchRoll, setSearchRoll] = useState('');
    const [studentData, setStudentData] = useState(null);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [isDeleting, setIsDeleting] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false); 

    const handleSearch = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });
        setStudentData(null);
        setShowConfirm(false); 
        
        try {
            const response = await axios.get(`http://localhost:5000/api/students/${searchRoll}`);
            if (response.data.success) {
                setStudentData(response.data.student);
            }
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || 'Student not found.' });
        }
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            const response = await axios.delete(`http://localhost:5000/api/students/${studentData.roll_number}`);
            if (response.data.success) {
                setStudentData(null);
                setSearchRoll('');
                setShowConfirm(false);
                setMessage({ type: 'success', text: response.data.message });
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to delete student. Please try again.' });
            setShowConfirm(false);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center shadow-sm">
                <button onClick={() => navigate('/dashboard')} className="flex items-center text-slate-500 hover:text-slate-800 font-bold transition text-sm mr-6">
                    <ArrowLeft size={18} className="mr-2"/> Back to Dashboard
                </button>
                <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">Remove Student</h1>
            </header>

            <main className="flex-grow flex p-8 gap-8 max-w-[800px] mx-auto w-full flex-col">
                
                {/* Standardized Search Bar */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Student Roll Number</p>
                    <form onSubmit={handleSearch} className="flex gap-4">
                        <div className="relative flex-grow">
                            <input 
                                type="text" 
                                required 
                                value={searchRoll} 
                                onChange={(e) => setSearchRoll(e.target.value.toUpperCase())} 
                                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] focus:ring-2 focus:ring-blue-100 outline-none font-bold text-slate-700 transition" 
                                placeholder="Enter Roll Number to search..." 
                            />
                            <Search className="absolute left-3.5 top-4 text-slate-400" size={20}/>
                        </div>
                        <button type="submit" className="bg-[#0F172A] hover:bg-slate-800 text-white font-bold px-8 rounded-xl shadow-md transition">
                            Search Student
                        </button>
                    </form>
                </div>

                {/* Status Message */}
                {message.text && (
                    <div className={`p-4 rounded-xl flex items-center font-bold text-sm ${message.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                        {message.type === 'error' ? <AlertCircle size={18} className="mr-2"/> : <CheckCircle size={18} className="mr-2"/>}
                        {message.text}
                    </div>
                )}

                {/* Profile Information Card with Fixed Image Logic */}
                {studentData && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 animate-in fade-in zoom-in-95 duration-300">
                        <div className="flex flex-col sm:flex-row items-center gap-6 mb-8 border-b border-slate-100 pb-8">
                            <div className="w-24 h-24 bg-slate-100 rounded-full border-4 border-slate-50 shadow-sm overflow-hidden flex-shrink-0">
                                <img 
                                    src={`/registered_students/${studentData.roll_number.replace('24EC', '')}.png`} 
                                    alt="Student Profile" 
                                    className="w-full h-full object-cover" 
                                    data-tried="false"
                                    onError={(e) => { 
                                        if (e.target.dataset.tried === "true") {
                                            e.target.src = `https://ui-avatars.com/api/?name=${studentData.full_name}&background=f1f5f9&color=64748b`;
                                        } else {
                                            e.target.dataset.tried = "true";
                                            // Fallback attempt: Try .PNG (uppercase) if .png fails
                                            e.target.src = `/registered_students/${studentData.roll_number.replace('24EC', '')}.PNG`;
                                        }
                                    }}
                                />
                            </div>
                            <div className="text-center sm:text-left">
                                <h2 className="text-3xl font-black text-[#0F172A] uppercase">{studentData.full_name}</h2>
                                <p className="text-slate-500 font-mono text-lg mt-1 mb-2">{studentData.roll_number}</p>
                                <span className="inline-block px-3 py-1 bg-slate-100 text-slate-600 text-xs font-bold uppercase rounded-md">
                                    {studentData.class} • {studentData.department} • Sec {studentData.section} • Year {studentData.year}
                                </span>
                            </div>
                        </div>

                        {/* Standard Button OR Inline Confirmation */}
                        {!showConfirm ? (
                            <button 
                                onClick={() => setShowConfirm(true)} 
                                className="w-full bg-white border border-rose-200 hover:bg-rose-50 hover:border-rose-300 text-rose-600 font-bold py-4 rounded-xl transition flex items-center justify-center text-lg"
                            >
                                <Trash2 size={20} className="mr-2" /> Remove Student Profile
                            </button>
                        ) : (
                            <div className="bg-rose-50 border border-rose-200 p-6 rounded-xl animate-in fade-in slide-in-from-top-2">
                                <h3 className="text-rose-800 font-bold mb-2 text-lg">Confirm Deletion</h3>
                                <p className="text-rose-700 text-sm font-medium mb-6">
                                    This will permanently delete the student's records and profile photo from the system. This action cannot be undone.
                                </p>
                                <div className="flex gap-4">
                                    <button 
                                        onClick={() => setShowConfirm(false)} 
                                        disabled={isDeleting}
                                        className="flex-1 bg-white border border-slate-300 text-slate-700 font-bold py-3.5 rounded-xl hover:bg-slate-50 transition disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button 
                                        onClick={handleDelete} 
                                        disabled={isDeleting}
                                        className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-3.5 rounded-xl transition flex justify-center items-center shadow-md disabled:opacity-50"
                                    >
                                        {isDeleting ? 'Deleting Data...' : 'Yes, Permanently Delete'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
};

export default RemoveStudent;