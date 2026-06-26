import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, KeyRound, User } from 'lucide-react';

const Login = () => {
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = (e) => {
        e.preventDefault();
        setIsLoading(true);
        setError('');

        setTimeout(() => {
            // STRICT CASE SENSITIVITY: Must match "Admin" and "admin" exactly
            if (credentials.username === "Admin" && credentials.password === "admin") {
                navigate('/dashboard');
            } else {
                setError('Incorrect Admin ID or Password. Please try again.');
                setIsLoading(false);
            }
        }, 800);
    };

    return (
        /* h-screen and overflow-hidden completely disable scrolling */
        <div className="h-screen w-full flex items-center justify-center bg-blue-50/50 p-4 font-sans overflow-hidden">
            
            {/* Tighter vertical padding (p-8) and proportional width (max-w-lg) */}
            <div className="bg-white p-8 md:p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] w-full max-w-lg border border-gray-100 flex flex-col justify-center">
                
                {/* Header Section with perfectly scaled SECE Logo */}
                <div className="flex flex-col items-center mb-6 text-center">
                    <img 
                        src="/sece-logo.jpg" 
                        alt="Sri Eshwar College of Engineering" 
                        className="w-28 md:w-32 h-auto mb-4 object-contain"
                    />
                    <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Admin Portal</h2>
                    <p className="text-gray-1000 text-sm mt-1 font-medium">ECE Department Attendance System</p>
                </div>

                {/* Error Banner (Slimmer padding) */}
                {error && (
                    <div className="mb-5 p-3 bg-red-50 border border-red-100 text-red-600 rounded-lg text-sm font-semibold text-center">
                        {error}
                    </div>
                )}

                {/* Login Form (Tighter gaps with space-y-5) */}
                <form onSubmit={handleLogin} className="space-y-5">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Admin ID</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-gray-400" />
                            </div>
                            <input 
                                type="text" 
                                required
                                placeholder="Enter your ID"
                                className="w-full pl-11 p-3.5 text-base bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium text-gray-900"
                                onChange={(e) => setCredentials({...credentials, username: e.target.value})}
                            />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1.5">Password</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                                <KeyRound className="h-5 w-5 text-gray-400" />
                            </div>
                            <input 
                                type="password" 
                                required
                                placeholder="Enter your password"
                                className="w-full pl-11 p-3.5 text-base bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all font-medium text-gray-900"
                                onChange={(e) => setCredentials({...credentials, password: e.target.value})}
                            />
                        </div>
                    </div>

                    <button 
                        disabled={isLoading}
                        className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white p-3.5 text-base rounded-xl font-bold tracking-wide transition-all shadow-md shadow-blue-200 flex justify-center items-center mt-2"
                    >
                        {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : 'Login'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Login;