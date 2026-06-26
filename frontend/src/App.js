import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './index.css'; // BRINGS TAILWIND BACK.

// Import all your pages and components
import Login from './components/Login'; 
import CameraDashboard from './pages/CameraDashboard';
import Register from './pages/Register';
import StudentLedger from './components/StudentLedger';
import StudentDetail from './components/StudentDetail';

// NEW IMPORTS: The actual components replacing the placeholders
import ModifyRecord from './pages/ModifyRecord';
import RemoveStudent from './pages/RemoveStudent';

function App() {
  return (
    <Router>
        <Routes>
            {/* Phase 1: Auth (Your original UI) */}
            <Route path="/" element={<Login />} />

            {/* Phase 2: Live Camera & Recognition */}
            <Route path="/dashboard" element={<CameraDashboard />} />
            
            {/* Admin Functions: Registration, Modification, and Deletion */}
            <Route path="/register" element={<Register />} />
            <Route path="/modify" element={<ModifyRecord />} />
            <Route path="/remove" element={<RemoveStudent />} />

            {/* Phase 5: Student Management */}
            <Route path="/ledger" element={<StudentLedger />} />
            <Route path="/attendance/:roll_no" element={<StudentDetail />} />

            {/* Fallback routing: Catches any unknown URLs and sends users to Login */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    </Router>
  );
}

export default App;