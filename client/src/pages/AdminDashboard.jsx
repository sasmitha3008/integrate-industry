import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart3, School, Users, GraduationCap, BookOpen, Plus, Award, 
  MapPin, Phone, Briefcase, FileText, CheckCircle, Clock, Trash, Calendar
} from 'lucide-react';

export default function AdminDashboard() {
  const { apiCall, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({ schools: 0, teachers: 0, students: 0, courses: 0, enrollments: 0, avgMarks: 0, attendance: [] });
  
  // Lists
  const [schools, setSchools] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);

  // Modals / Forms
  const [showSchoolModal, setShowSchoolModal] = useState(false);
  const [schoolForm, setSchoolForm] = useState({ name: '', location: '', contact: '' });
  
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [courseForm, setCourseForm] = useState({ name: '', code: '', description: '', duration: '6 Months', skillsRaw: '' });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [statsData, schoolsData, teachersData, studentsData, coursesData] = await Promise.all([
        apiCall('/admin/stats'),
        apiCall('/admin/schools'),
        apiCall('/admin/teachers'),
        apiCall('/admin/students'),
        apiCall('/admin/courses')
      ]);

      setStats(statsData);
      setSchools(schoolsData);
      setTeachers(teachersData);
      setStudents(studentsData);
      setCourses(coursesData);
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateSchool = async (e) => {
    e.preventDefault();
    try {
      await apiCall('/admin/schools', {
        method: 'POST',
        body: JSON.stringify(schoolForm)
      });
      setShowSchoolModal(false);
      setSchoolForm({ name: '', location: '', contact: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      const skillsArray = courseForm.skillsRaw
        .split(',')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      await apiCall('/admin/courses', {
        method: 'POST',
        body: JSON.stringify({
          name: courseForm.name,
          code: courseForm.code,
          description: courseForm.description,
          duration: courseForm.duration,
          skills: skillsArray
        })
      });
      setShowCourseModal(false);
      setCourseForm({ name: '', code: '', description: '', duration: '6 Months', skillsRaw: '' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCourse = async (id) => {
    if (!window.confirm("Are you sure you want to delete this course?")) return;
    try {
      await apiCall(`/admin/courses/${id}`, { method: 'DELETE' });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Header */}
      <header className="navbar glass-panel" style={{ borderRadius: '0 0 16px 16px', margin: '0 16px' }}>
        <div className="navbar-brand">
          <GraduationCap size={28} />
          <span>VTM Admin Panel</span>
        </div>
        <div className="navbar-actions">
          <button className="btn btn-outline" onClick={logout}>Sign Out</button>
        </div>
      </header>

      <div className="dashboard-layout" style={{ margin: '16px' }}>
        {/* Sidebar */}
        <aside className="sidebar glass-panel" style={{ height: 'calc(100vh - 120px)', top: '16px' }}>
          <div style={{ marginBottom: '16px', paddingLeft: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Main Navigation</span>
          </div>
          <button className={`sidebar-nav-item btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <BarChart3 size={18} /> Overview
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'schools' ? 'active' : ''}`} onClick={() => setActiveTab('schools')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <School size={18} /> Schools
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'teachers' ? 'active' : ''}`} onClick={() => setActiveTab('teachers')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <Users size={18} /> Teachers
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'students' ? 'active' : ''}`} onClick={() => setActiveTab('students')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <GraduationCap size={18} /> Students
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'courses' ? 'active' : ''}`} onClick={() => setActiveTab('courses')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <BookOpen size={18} /> Courses
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="main-content glass-panel" style={{ marginLeft: '24px', borderRadius: '16px' }}>
          {error && (
            <div style={{ padding: '16px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger-color)', borderRadius: '8px', marginBottom: '24px', fontWeight: '500' }}>
              {error}
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
              <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary-color)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }}></div>
              <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div>
                  <h1 className="page-title">Admin Dashboard</h1>
                  <p className="page-subtitle">Overall vocational training coordination and statistics across elementary and secondary levels.</p>

                  {/* Grid Stats */}
                  <div className="grid-cols-4">
                    <div className="glass-panel stat-card">
                      <div className="stat-info">
                        <h3>Schools</h3>
                        <p>{stats.schools}</p>
                      </div>
                      <div className="stat-icon-wrapper primary">
                        <School size={22} />
                      </div>
                    </div>

                    <div className="glass-panel stat-card">
                      <div className="stat-info">
                        <h3>Teachers</h3>
                        <p>{stats.teachers}</p>
                      </div>
                      <div className="stat-icon-wrapper accent">
                        <Users size={22} />
                      </div>
                    </div>

                    <div className="glass-panel stat-card">
                      <div className="stat-info">
                        <h3>Students</h3>
                        <p>{stats.students}</p>
                      </div>
                      <div className="stat-icon-wrapper primary">
                        <GraduationCap size={22} />
                      </div>
                    </div>

                    <div className="glass-panel stat-card">
                      <div className="stat-info">
                        <h3>Avg Skill Marks</h3>
                        <p>{stats.avgMarks}%</p>
                      </div>
                      <div className="stat-icon-wrapper accent">
                        <Award size={22} />
                      </div>
                    </div>
                  </div>

                  {/* Custom Charts Row */}
                  <div className="grid-cols-2">
                    <div className="glass-panel" style={{ padding: '24px' }}>
                      <h2 style={{ fontSize: '1.1rem', marginBottom: '16px', fontWeight: '700' }}>Attendance Rates</h2>
                      <div className="custom-chart-bar-container">
                        {stats.attendance && stats.attendance.length > 0 ? (
                          stats.attendance.map((a, idx) => {
                            // Find percentage based on total count
                            const total = stats.attendance.reduce((sum, item) => sum + item.count, 0);
                            const percent = Math.round((a.count / total) * 100);
                            return (
                              <div key={idx} className="custom-chart-bar-wrapper">
                                <div style={{ height: `${percent}%` }} className="custom-chart-bar"></div>
                                <span className="custom-chart-label">{a.status.toUpperCase()} ({percent}%)</span>
                              </div>
                            );
                          })
                        ) : (
                          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 'auto' }}>No attendance logged yet</p>
                        )}
                      </div>
                    </div>

                    <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                      <h2 style={{ fontSize: '1.1rem', marginBottom: '16px', fontWeight: '700' }}>Operational Status</h2>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Total Registered Courses</span>
                          <span className="badge badge-primary">{stats.courses} Active</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Active Course Enrollments</span>
                          <span className="badge badge-success">{stats.enrollments} Students</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SCHOOLS TAB */}
              {activeTab === 'schools' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div>
                      <h1 className="page-title">Registered Schools</h1>
                      <p className="page-subtitle" style={{ marginBottom: 0 }}>Partner educational institutes offering vocational programs.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowSchoolModal(true)}>
                      <Plus size={16} /> Add School
                    </button>
                  </div>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>School Name</th>
                          <th>Location</th>
                          <th>Contact Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {schools.map(s => (
                          <tr key={s.id}>
                            <td style={{ fontWeight: '600' }}>{s.name}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <MapPin size={14} style={{ color: 'var(--text-muted)' }} />
                                {s.location}
                              </div>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Phone size={14} style={{ color: 'var(--text-muted)' }} />
                                {s.contact || 'N/A'}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TEACHERS TAB */}
              {activeTab === 'teachers' && (
                <div>
                  <h1 className="page-title">Vocational Instructors</h1>
                  <p className="page-subtitle">Teachers running skill-based classes and workshops.</p>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Instructor Name</th>
                          <th>Affiliated School</th>
                          <th>Specialization</th>
                          <th>Contact Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teachers.length === 0 ? (
                          <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No teachers registered yet.</td></tr>
                        ) : (
                          teachers.map(t => (
                            <tr key={t.id}>
                              <td style={{ fontWeight: '600' }}>{t.name}</td>
                              <td>{t.school_name || 'Unassigned'}</td>
                              <td>
                                <span className="badge badge-primary">{t.specialization}</span>
                              </td>
                              <td>{t.contact || t.email}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* STUDENTS TAB */}
              {activeTab === 'students' && (
                <div>
                  <h1 className="page-title">Student Records</h1>
                  <p className="page-subtitle">Elementary & secondary vocational pupils enrolled in the system.</p>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Pupil Name</th>
                          <th>Grade</th>
                          <th>School</th>
                          <th>Email Address</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.length === 0 ? (
                          <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No students enrolled.</td></tr>
                        ) : (
                          students.map(st => (
                            <tr key={st.id}>
                              <td style={{ fontWeight: '600' }}>{st.name}</td>
                              <td>{st.grade}</td>
                              <td>{st.school_name || 'Unassigned'}</td>
                              <td>{st.email}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* COURSES TAB */}
              {activeTab === 'courses' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div>
                      <h1 className="page-title">Vocational Course Catalog</h1>
                      <p className="page-subtitle" style={{ marginBottom: 0 }}>Define vocational curricula and individual skill items.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowCourseModal(true)}>
                      <Plus size={16} /> Add Course
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
                    {courses.map(c => (
                      <div key={c.id} className="glass-panel" style={{ padding: '24px', position: 'relative' }}>
                        <button 
                          onClick={() => handleDeleteCourse(c.id)}
                          style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: 'var(--danger-color)', cursor: 'pointer' }}
                          title="Delete Course"
                        >
                          <Trash size={18} />
                        </button>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary-color)', background: 'var(--primary-glow)', padding: '4px 8px', borderRadius: '6px' }}>{c.code}</span>
                        <h2 style={{ fontSize: '1.2rem', marginTop: '12px', fontWeight: '700' }}>{c.name}</h2>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '8px 0 16px 0', minHeight: '40px' }}>{c.description}</p>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '12px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Duration:</span>
                          <span style={{ fontWeight: '600' }}>{c.duration}</span>
                        </div>

                        <div>
                          <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-muted)', display: 'block', marginBottom: '8px', textTransform: 'uppercase' }}>Key Skills Covered:</span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {c.skills && c.skills.length > 0 ? (
                              c.skills.map(s => (
                                <span key={s.id} className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{s.name}</span>
                              ))
                            ) : (
                              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No skill modules added yet.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* MODALS */}
      {showSchoolModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <h2 style={{ marginBottom: '20px', fontWeight: '700' }}>Register New School</h2>
            <form onSubmit={handleCreateSchool}>
              <div className="form-group">
                <label>School Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={schoolForm.name} 
                  onChange={e => setSchoolForm({...schoolForm, name: e.target.value})} 
                  placeholder="e.g. Richmond College" 
                  required 
                />
              </div>
              <div className="form-group">
                <label>Location (City/Region)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={schoolForm.location} 
                  onChange={e => setSchoolForm({...schoolForm, location: e.target.value})} 
                  placeholder="e.g. Galle, Sri Lanka" 
                  required 
                />
              </div>
              <div className="form-group">
                <label>Contact Number / Info</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={schoolForm.contact} 
                  onChange={e => setSchoolForm({...schoolForm, contact: e.target.value})} 
                  placeholder="e.g. +94 91 222 3456" 
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowSchoolModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save School</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCourseModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '550px' }}>
            <h2 style={{ marginBottom: '20px', fontWeight: '700' }}>Create Vocational Course</h2>
            <form onSubmit={handleCreateCourse}>
              <div className="form-group">
                <label>Course Title</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={courseForm.name} 
                  onChange={e => setCourseForm({...courseForm, name: e.target.value})} 
                  placeholder="e.g. Graphic Design & Brand Identity" 
                  required 
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Course Code</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    value={courseForm.code} 
                    onChange={e => setCourseForm({...courseForm, code: e.target.value})} 
                    placeholder="e.g. DES-202" 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>Duration</label>
                  <select 
                    className="form-control" 
                    value={courseForm.duration} 
                    onChange={e => setCourseForm({...courseForm, duration: e.target.value})}
                  >
                    <option value="3 Months">3 Months</option>
                    <option value="6 Months">6 Months</option>
                    <option value="1 Year">1 Year</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea 
                  className="form-control" 
                  value={courseForm.description} 
                  onChange={e => setCourseForm({...courseForm, description: e.target.value})} 
                  placeholder="Outline key objectives and target outputs..." 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                />
              </div>
              <div className="form-group">
                <label>Target Practical Skills (Comma Separated)</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={courseForm.skillsRaw} 
                  onChange={e => setCourseForm({...courseForm, skillsRaw: e.target.value})} 
                  placeholder="e.g. Logo Crafting, Layout Composition, Vector Drawing" 
                  required 
                />
                <small style={{ color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>These represent learning components scored inside the gradebook.</small>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCourseModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Course</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
