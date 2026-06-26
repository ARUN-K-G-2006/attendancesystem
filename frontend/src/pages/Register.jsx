import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Camera, UserCheck, RefreshCcw, AlertCircle } from 'lucide-react';

const Register = () => {
    const navigate = useNavigate();
    const imageRef = useRef(null);
    
    // Initial Form State (used for resetting after success)
    const initialFormState = {
        full_name: '',
        roll_number: '',
        class: 'B.E.',
        section: 'A',
        department: 'ECE',
        year: '1',
        email: '',
        phone: ''
    };
    
    // State Management
    const [capturedImage, setCapturedImage] = useState(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const [formData, setFormData] = useState(initialFormState);
    
    // NEW: Stability Key to auto-retry the ESP32-CAM video stream if it disconnects
    const [streamKey, setStreamKey] = useState(Date.now());

    // Handle Input Changes
    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    // Capture Frame from MJPEG Stream
    const handleCapture = () => {
        if (!imageRef.current) return;
        
        // Create a hidden canvas to draw the current video frame
        const canvas = document.createElement('canvas');
        canvas.width = imageRef.current.naturalWidth || 640;
        canvas.height = imageRef.current.naturalHeight || 480;
        const ctx = canvas.getContext('2d');
        
        // Draw the image onto the canvas and convert to base64
        ctx.drawImage(imageRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        setCapturedImage(dataUrl);
    };

    // Convert Base64 to Blob for File Upload
    const dataURLtoBlob = (dataurl) => {
        let arr = dataurl.split(','), mime = arr[0].match(/:(.*?);/)[1];
        let bstr = atob(arr[1]), n = bstr.length, u8arr = new Uint8Array(n);
        while (n--) { u8arr[n] = bstr.charCodeAt(n); }
        return new Blob([u8arr], { type: mime });
    };

    // Submit to Node.js Backend
    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage({ type: '', text: '' });

        if (!capturedImage) {
            setMessage({ type: 'error', text: 'Please capture a face before registering.' });
            return;
        }
        if (!formData.roll_number || !formData.full_name) {
            setMessage({ type: 'error', text: 'Roll Number and Full Name are required.' });
            return;
        }

        setIsSubmitting(true);

        try {
            // Prepare FormData for Multer (Node.js)
            const submitData = new FormData();
            Object.keys(formData).forEach(key => submitData.append(key, formData[key]));
            
            const imageBlob = dataURLtoBlob(capturedImage);
            submitData.append('photo', imageBlob, `${formData.roll_number}.jpg`);

            // Send to Backend
            const response = await axios.post('http://localhost:5000/api/students/register', submitData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            if (response.data.success) {
                setMessage({ type: 'success', text: `Student ${formData.full_name} registered successfully!` });
                
                // Clear state and image after successful registration
                setFormData(initialFormState);
                setCapturedImage(null);
                
                // Auto-redirect back to dashboard
                setTimeout(() => navigate('/dashboard'), 2000); 
            }
        } catch (error) {
            const errorMsg = error.response?.data?.message || 'Failed to register student. Please try again.';
            setMessage({ type: 'error', text: errorMsg });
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
                <h1 className="text-2xl font-black text-[#0F172A] tracking-tight">New Student Registration</h1>
            </header>

            <main className="flex-grow flex p-8 gap-8 max-w-[1600px] mx-auto w-full">
                
                {/* Left Column: Camera / Capture Preview */}
                <div className="w-1/2 flex flex-col gap-4">
                    <div className="bg-[#0F172A] rounded-2xl overflow-hidden shadow-lg border border-slate-200 relative aspect-video flex items-center justify-center">
                        {!capturedImage ? (
                            <img 
                                key={streamKey}
                                ref={imageRef}
                                src="http://localhost:5001/video_feed" 
                                crossOrigin="anonymous"
                                alt="Live Setup Stream" 
                                className="w-full h-full object-cover"
                                onError={(e) => { 
                                    // AUTO-RECONNECT LOGIC: 
                                    // If stream drops, increment the key to force a React re-render of the img tag
                                    setTimeout(() => setStreamKey(Date.now()), 2000);
                                }}
                            />
                        ) : (
                            <img 
                                src={capturedImage} 
                                alt="Captured Face" 
                                className="w-full h-full object-cover"
                            />
                        )}
                        
                        <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 z-20">
                            <p className="text-white font-mono text-xs font-bold">
                                {capturedImage ? 'PREVIEW MODE' : 'LIVE ESP32-CAM FEED'}
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        {!capturedImage ? (
                            <button onClick={handleCapture} className="w-full bg-[#0F172A] hover:bg-slate-800 text-white font-bold py-4 rounded-xl shadow-md transition flex items-center justify-center text-lg">
                                <Camera size={24} className="mr-2" /> Capture Face
                            </button>
                        ) : (
                            <button onClick={() => setCapturedImage(null)} className="w-full bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold py-4 rounded-xl shadow-sm transition flex items-center justify-center text-lg">
                                <RefreshCcw size={20} className="mr-2" /> Retake Photo
                            </button>
                        )}
                    </div>
                </div>

                {/* Right Column: Registration Form */}
                <div className="w-1/2 bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
                    <h2 className="text-lg font-black text-[#0F172A] mb-6 uppercase tracking-wider">Student Details</h2>
                    
                    {message.text && (
                        <div className={`p-4 rounded-xl mb-6 flex items-center font-bold text-sm ${message.type === 'error' ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                            {message.type === 'error' ? <AlertCircle size={18} className="mr-2"/> : <UserCheck size={18} className="mr-2"/>}
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="grid grid-cols-2 gap-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Roll Number *</label>
                                <input type="text" name="roll_number" required value={formData.roll_number} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] focus:ring-2 focus:ring-blue-100 outline-none font-bold text-slate-700 transition" placeholder="e.g. 24EC001" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Full Name *</label>
                                <input type="text" name="full_name" required value={formData.full_name} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] focus:ring-2 focus:ring-blue-100 outline-none font-bold text-slate-700 transition" placeholder="e.g. Abhinav K" />
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Class</label>
                                <select name="class" value={formData.class} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white outline-none font-bold text-slate-700">
                                    <option value="B.E.">B.E.</option>
                                    <option value="M.E.">M.E.</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Section</label>
                                <select name="section" value={formData.section} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white outline-none font-bold text-slate-700">
                                    <option value="A">A</option>
                                    <option value="B">B</option>
                                    <option value="C">C</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Year</label>
                                <select name="year" value={formData.year} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white outline-none font-bold text-slate-700">
                                    <option value="1">1st Year</option>
                                    <option value="2">2nd Year</option>
                                    <option value="3">3rd Year</option>
                                    <option value="4">4th Year</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Email Address</label>
                                <input type="email" name="email" value={formData.email} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-medium text-slate-700" placeholder="student@college.edu" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Phone Number</label>
                                <input type="tel" name="phone" value={formData.phone} onChange={handleInputChange} className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#3B82F6] outline-none font-medium text-slate-700" placeholder="+91 xxxxx xxxxx" />
                            </div>
                        </div>

                        <div className="pt-6 mt-4 border-t border-slate-100">
                            <button 
                                type="submit" 
                                disabled={isSubmitting || !capturedImage}
                                className="w-full bg-[#3B82F6] hover:bg-blue-600 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl shadow-md transition flex items-center justify-center text-lg"
                            >
                                {isSubmitting ? 'Registering...' : 'Confirm & Register Student'}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
};

export default Register;