import React from 'react';
import './App.css';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminSchedule from './pages/admin/AdminSchedule';
import AdminUsers from './pages/admin/AdminUsers';
import AdminDoctors from './pages/admin/AdminDoctors';
import AdminDepartments from './pages/admin/AdminDepartments';
import AdminBilling from './pages/admin/AdminBilling';
import AdminEnquiries from './pages/admin/AdminEnquiries';
import AdminFeedback from './pages/admin/AdminFeedback';

import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorSchedule from './pages/doctor/DoctorSchedule';
import DoctorPrescriptions from './pages/doctor/DoctorPrescriptions';
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientBookAppointment from './pages/patient/PatientBookAppointment';
import PatientPrescriptions from './pages/patient/PatientPrescriptions';
import ChatPage from './pages/ChatPage';
import Appointments from './pages/Appointments';
import LandingPage from './pages/LandingPage';
import Placeholder from './pages/Placeholder';
import Profile from './pages/Profile';
import VideoCall from './pages/VideoCall';

// Protected Route wrapper
const ProtectedRoute = ({ children, allowedRole }) => {
  const { user, token, loading } = React.useContext(AuthContext);

  // If loading, show professional spinner
  if (loading) return (
    <div className="vh-100 d-flex align-items-center justify-content-center bg-light">
      <div className="text-center">
        <div className="spinner-border text-primary mb-3"></div>
        <div className="text-sub">Initialising secure session...</div>
      </div>
    </div>
  );

  // If no token, redirect to Landing Page via root
  if (!token) return <Navigate to="/" replace />;

  // Only redirect if user exists and role is definitely wrong
  if (user && allowedRole && user.role !== allowedRole) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  // If we have token but user is still null after loading (rare inconsistency)
  if (!user && !loading && token) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const RootRedirect = () => {
  const { user, token, loading } = React.useContext(AuthContext);

  if (loading) return null;

  if (token && user) {
    return <Navigate to={`/${user.role}`} replace />;
  }

  return <LandingPage />;
};

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  return (
    <AuthProvider>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
      <Router>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/admin/*" element={
            <ProtectedRoute allowedRole="admin">
              <Routes>
                <Route path="/" element={<AdminDashboard />} />
                <Route path="/appointments" element={<Appointments />} />
                <Route path="/book-appointment" element={<PatientBookAppointment />} />
                <Route path="/schedule" element={<AdminSchedule />} />
                <Route path="/users" element={<AdminUsers />} />
                <Route path="/doctors" element={<AdminDoctors />} />
                <Route path="/departments" element={<AdminDepartments />} />
                <Route path="/billing" element={<AdminBilling />} />
                <Route path="/enquiries" element={<AdminEnquiries />} />
                <Route path="/feedback" element={<AdminFeedback />} />
                <Route path="/profile" element={<Profile />} />
              </Routes>
            </ProtectedRoute>
          } />

          <Route path="/doctor/*" element={
            <ProtectedRoute allowedRole="doctor">
              <Routes>
                <Route path="/" element={<DoctorDashboard />} />
                <Route path="/appointments" element={<Appointments />} />
                <Route path="/schedule" element={<DoctorSchedule />} />
                <Route path="/prescriptions" element={<DoctorPrescriptions />} />
                <Route path="/chat" element={<ChatPage breadcrumb="Doctor / Chat" />} />
                <Route path="/profile" element={<Profile />} />
              </Routes>
            </ProtectedRoute>
          } />

          <Route path="/patient/*" element={
            <ProtectedRoute allowedRole="patient">
              <Routes>
                <Route path="/" element={<PatientDashboard />} />
                <Route path="/appointments" element={<Appointments />} />
                <Route path="/book-appointment" element={<PatientBookAppointment />} />
                <Route path="/prescriptions" element={<PatientPrescriptions />} />
                <Route path="/chat" element={<ChatPage breadcrumb="Patient / Chat" />} />
                <Route path="/profile" element={<Profile />} />
              </Routes>
            </ProtectedRoute>
          } />

          <Route path="/video-call/:id" element={
            <ProtectedRoute>
              <VideoCall />
            </ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
