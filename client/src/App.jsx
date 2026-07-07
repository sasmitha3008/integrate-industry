import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import ThemeToggle from './components/ThemeToggle';

function MainApp() {
  const { user } = useAuth();

  // Route according to user role
  if (!user) {
    return (
      <>
        <div style={{ position: 'fixed', top: '16px', right: '16px', zIndex: 1000 }}>
          <ThemeToggle />
        </div>
        <Login />
      </>
    );
  }

  return (
    <>
      <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 1000 }}>
        <div className="glass-panel" style={{ padding: '4px', borderRadius: '50%', boxShadow: '0 8px 30px rgba(0,0,0,0.15)' }}>
          <ThemeToggle />
        </div>
      </div>
      {user.user.role === 'admin' && <AdminDashboard />}
      {user.user.role === 'teacher' && <TeacherDashboard />}
      {user.user.role === 'student' && <StudentDashboard />}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
