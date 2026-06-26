import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Search, CheckCircle, AlertCircle, Save } from 'lucide-react';

const ModifyRecord = () => {
    const navigate = useNavigate();
    const [searchRoll, setSearchRoll] = useState('');
    const [studentData, setStudentData] = useState(null);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });
        setStudentData(null);
        
        try {
            const response = await axios.get(`http://localhost:5000/api/students/${searchRoll}`);
            if (response.data.success) {
                setStudentData(response.data.student);
            }
        } catch (error) {
            setMessage({ type: 'error', text: error.response?.data?.message || 'Student not found.' });
        }
    };

    const handleInputChange = (e) => {
        setStudentData({ ...studentData, [e.target.name]: e.target.value });
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const response = await axios.put(`http://localhost:5000/api/students/${studentData.roll_number}`, studentData);
            if (response.data.success) {
                setMessage({ type: 'success', text: response.data.message });
                setTimeout(() => navigate('/dashboard'), 2000);
            }
        } catch (error) {
            setMessage({ type: 'error', text: 'Failed to update records. Please try again.' });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
            <header className="bg-white border-b border-slate-200 px-8 py-4 flex items-center shadow-sm">
                <button onClick={() => navigate('/dashboard')} className="flex items-center text-slate-500 hover:text-[#3B82F6] font-bold transition text-sm mr-6">
                    <ArrowLeft size={18} className="mr-2"/> Back to Dashboard
                </button>
                <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">Modify Student Records</h1>
            </header>

            <main className="flex-grow flex p-8 gap-8 max-w-[800px] mx-auto w-full flex-col">
                
                {/* Search Bar */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <form onSubmit={handleSearch} className="flex gap-4">
                        <div className="relative flex-grow">
                            <input 
                                type="text" 
                                required 
                                value={searchRoll} 
                                onChange={(e) => setSearchRoll(e.target.value.toUpperCase())} 
                                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] focus:ring-2 focus:ring-blue-100 outline-none font-bold text-slate-700 transition" 
                                placeholder="Enter Roll Number (e.g. 24EC001)" 
                            />
                            <Search className="absolute left-3.5 top-4 text-slate-400" size={20}/>
                        </div>
                        <button type="submit" className="bg-[#0F172A] hover:bg-slate-800 text-white font-bold px-8 rounded-xl shadow-md transition">
                            Fetch Details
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

                {/* Edit Form with Smart Profile Image Integration */}
                {studentData && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                        
                        <div className="flex flex-col sm:flex-row items-center gap-5 mb-6 border-b border-slate-100 pb-6">
                            <div className="w-20 h-20 bg-slate-100 rounded-full border-4 border-slate-50 shadow-sm overflow-hidden flex-shrink-0">
                                <img 
                                    src={`/registered_students/${studentData.roll_number}.png`} 
                                    alt="Student Profile" 
                                    className="w-full h-full object-cover" 
                                    data-tried="false"
                                    onError={(e) => { 
                                        if (e.target.dataset.tried === "true") {
                                            e.target.src = `https://ui-avatars.com/api/?name=${studentData.full_name}&background=eff6ff&color=1e40af`;
                                        } else {
                                            e.target.dataset.tried = "true";
                                            // Fallback attempt: Try stripping '24EC' just like the Ledger does
                                            e.target.src = `/registered_students/${studentData.roll_number.replace('24EC', '')}.png`;
                                        }
                                    }}
                                />
                            </div>
                            <div className="text-center sm:text-left">
                                <h2 className="text-xl font-black text-[#0F172A] uppercase tracking-wider">Edit Details</h2>
                                <p className="text-[#3B82F6] font-mono font-bold mt-1 text-sm bg-blue-50 inline-block px-3 py-1 rounded-md">{studentData.roll_number}</p>
                            </div>
                        </div>
                        
                        <form onSubmit={handleUpdate} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Full Name *</label>
                                <input type="text" name="full_name" required value={studentData.full_name} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-bold text-slate-700 transition" />
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Class</label>
                                    <select name="class" value={studentData.class} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-bold text-slate-700">
                                        <option value="B.E.">B.E.</option>
                                        <option value="M.E.">M.E.</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Section</label>
                                    <select name="section" value={studentData.section} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-bold text-slate-700">
                                        <option value="A">A</option>
                                        <option value="B">B</option>
                                        <option value="C">C</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Dept</label>
                                    <input type="text" name="department" value={studentData.department} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-bold text-slate-700" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Year</label>
                                    <select name="year" value={studentData.year} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-bold text-slate-700">
                                        <option value="1">1</option>
                                        <option value="2">2</option>
                                        <option value="3">3</option>
                                        <option value="4">4</option>
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Email Address</label>
                                    <input type="email" name="email" value={studentData.email || ''} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-medium text-slate-700" placeholder="student@college.edu" />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Phone Number</label>
                                    <input type="tel" name="phone" value={studentData.phone || ''} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-medium text-slate-700" placeholder="+91 xxxxx xxxxx" />
                                </div>
                            </div>

                            <div className="pt-6 mt-4 border-t border-slate-100">
                                <button 
                                    type="submit" 
                                    disabled={isSubmitting}
                                    className="w-full bg-[#3B82F6] hover:bg-blue-600 text-white font-black py-4 rounded-xl shadow-md transition flex items-center justify-center text-lg disabled:opacity-50"
                                >
                                    <Save size={20} className="mr-2" /> 
                                    {isSubmitting ? 'Updating Database...' : 'Save & Update Records'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
        </div>
    );
};

export default ModifyRecord;