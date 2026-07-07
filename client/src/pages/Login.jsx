import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, BookOpen, GraduationCap, UserPlus, LogIn, Mail, Lock, User, Calendar, Briefcase, Phone } from 'lucide-react';

export default function Login() {
  const { login, register, apiBaseUrl } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [schools, setSchools] = useState([]);

  // Form states
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [name, setName] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [grade, setGrade] = useState('Grade 10');
  const [dob, setDob] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [contact, setContact] = useState('');

  // Fetch schools list for sign up dropdown
  useEffect(() => {
    if (isRegister) {
      fetch(`${apiBaseUrl}/auth/schools`)
        .then(res => res.json())
        .then(data => {
          setSchools(data);
          if (data.length > 0) setSchoolId(data[0].id);
        })
        .catch(err => console.error("Error loading schools list", err));
    }
  }, [isRegister]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (isRegister) {
        const payload = {
          username,
          email,
          password,
          role,
          name,
          schoolId: parseInt(schoolId),
          grade: role === 'student' ? grade : undefined,
          dob: role === 'student' ? dob : undefined,
          specialization: role === 'teacher' ? specialization : undefined,
          contact: role === 'teacher' ? contact : undefined
        };
        await register(payload);
        setSuccess('Account created! You can now login.');
        setIsRegister(false);
        // Clear registration specific fields
        setEmail('');
      } else {
        await login(username, password);
      }
    } catch (err) {
      setError(err.message || 'An error occurred. Please try again.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="glass-panel auth-card">
        <div className="auth-header">
          <div style={{ display: 'inline-flex', padding: '12px', background: 'var(--primary-glow)', color: 'var(--primary-color)', borderRadius: '12px', marginBottom: '16px' }}>
            <GraduationCap size={32} />
          </div>
          <h2>{isRegister ? 'Join the System' : 'Welcome Back'}</h2>
          <p>{isRegister ? 'Create an account to access learning resources' : 'Sign in to access your dashboard'}</p>
        </div>

        {error && (
          <div style={{ padding: '12px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger-color)', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '20px', fontWeight: '500' }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ padding: '12px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success-color)', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '20px', fontWeight: '500' }}>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Username</label>
            <div style={{ position: 'relative' }}>
              <User size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: '44px' }}
                placeholder="Enter username"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          {isRegister && (
            <>
              <div className="form-group">
                <label>Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    className="form-control"
                    style={{ paddingLeft: '44px' }}
                    placeholder="name@school.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    className="form-control"
                    style={{ paddingLeft: '44px' }}
                    placeholder="Enter full name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Select School</label>
                <select className="form-control" value={schoolId} onChange={e => setSchoolId(e.target.value)} required>
                  {schools.length === 0 ? (
                    <option value="">No schools available</option>
                  ) : (
                    schools.map(s => (
                      <option key={s.id} value={s.id}>{s.name} - {s.location}</option>
                    ))
                  )}
                </select>
              </div>

              <div className="form-group">
                <label>I am registering as a</label>
                <div style={{ display: 'flex', gap: '16px', marginTop: '8px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '500', cursor: 'pointer' }}>
                    <input type="radio" checked={role === 'student'} onChange={() => setRole('student')} />
                    Student
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '500', cursor: 'pointer' }}>
                    <input type="radio" checked={role === 'teacher'} onChange={() => setRole('teacher')} />
                    Teacher
                  </label>
                </div>
              </div>

              {role === 'student' && (
                <>
                  <div className="form-group">
                    <label>Grade Level</label>
                    <select className="form-control" value={grade} onChange={e => setGrade(e.target.value)}>
                      <option value="Grade 9">Grade 9</option>
                      <option value="Grade 10">Grade 10</option>
                      <option value="Grade 11">Grade 11</option>
                      <option value="Grade 12">Grade 12</option>
                      <option value="Grade 13">Grade 13</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Date of Birth</label>
                    <div style={{ position: 'relative' }}>
                      <Calendar size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                      <input
                        type="date"
                        className="form-control"
                        style={{ paddingLeft: '44px' }}
                        value={dob}
                        onChange={e => setDob(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              {role === 'teacher' && (
                <>
                  <div className="form-group">
                    <label>Specialization</label>
                    <div style={{ position: 'relative' }}>
                      <Briefcase size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        className="form-control"
                        style={{ paddingLeft: '44px' }}
                        placeholder="e.g. Electrical, Carpentry, IT"
                        value={specialization}
                        onChange={e => setSpecialization(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Contact Number</label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                      <input
                        type="text"
                        className="form-control"
                        style={{ paddingLeft: '44px' }}
                        placeholder="+94 7X XXX XXXX"
                        value={contact}
                        onChange={e => setContact(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
              <input
                type="password"
                className="form-control"
                style={{ paddingLeft: '44px' }}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%', height: '48px', gap: '8px' }}>
            {isRegister ? <UserPlus size={18} /> : <LogIn size={18} />}
            {isRegister ? 'Register Account' : 'Sign In'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '24px', fontSize: '0.875rem' }}>
          <span style={{ color: 'var(--text-secondary)' }}>
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          </span>
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setSuccess('');
            }}
            style={{ background: 'none', border: 'none', color: 'var(--primary-color)', fontWeight: '600', cursor: 'pointer', textDecoration: 'underline' }}
          >
            {isRegister ? 'Sign In' : 'Register Here'}
          </button>
        </div>
      </div>
    </div>
  );
}
