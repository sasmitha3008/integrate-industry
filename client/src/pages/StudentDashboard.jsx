import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  BookOpen, Award, FileText, CheckCircle, Clock, MapPin, 
  User, Send, GraduationCap, Grid, RefreshCw, Bookmark, ListTodo
} from 'lucide-react';

export default function StudentDashboard() {
  const { apiCall, logout, user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // Courses Lists
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  
  // Progress & Details
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [progress, setProgress] = useState(null);
  
  // Assignments
  const [assignments, setAssignments] = useState([]);
  const [submittingAssignment, setSubmittingAssignment] = useState(null);
  const [submissionText, setSubmissionText] = useState('');

  // Certificate
  const [activeCertificate, setActiveCertificate] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const enrolledData = await apiCall('/student/courses/enrolled');
      const availableData = await apiCall('/student/courses/available');
      const assignmentsData = await apiCall('/student/assignments');

      setEnrolledCourses(enrolledData);
      setAvailableCourses(availableData);
      setAssignments(assignmentsData);

      if (enrolledData.length > 0) {
        setSelectedCourseId(enrolledData[0].id);
      }
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Fetch progress stats when selected course changes
  const fetchProgress = async () => {
    if (!selectedCourseId) return;
    try {
      const data = await apiCall(`/student/progress/${selectedCourseId}`);
      setProgress(data);
    } catch (err) {
      console.error(err);
      setProgress(null);
    }
  };

  useEffect(() => {
    if (selectedCourseId) {
      fetchProgress();
    }
  }, [selectedCourseId]);

  const handleEnroll = async (courseId) => {
    setError('');
    setSuccess('');
    try {
      await apiCall('/student/courses/enroll', {
        method: 'POST',
        body: JSON.stringify({ courseId })
      });
      setSuccess('Successfully enrolled in course!');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiCall('/student/assignments/submit', {
        method: 'POST',
        body: JSON.stringify({
          assignmentId: submittingAssignment.id,
          submissionText
        })
      });
      setSuccess('Assignment submitted successfully.');
      setSubmittingAssignment(null);
      setSubmissionText('');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleViewCertificate = async (courseId) => {
    setError('');
    setActiveCertificate(null);
    try {
      const cert = await apiCall(`/student/certificate/${courseId}`);
      setActiveCertificate(cert);
    } catch (err) {
      setError(err.message || 'Unable to generate certificate. Please complete all practical skills.');
    }
  };

  const activeCourse = enrolledCourses.find(c => c.id === parseInt(selectedCourseId));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Header */}
      <header className="navbar glass-panel" style={{ borderRadius: '0 0 16px 16px', margin: '0 16px' }}>
        <div className="navbar-brand">
          <GraduationCap size={28} />
          <span>VTM Student Dashboard</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Welcome, <strong>{user?.user?.profile?.name || user?.user?.username}</strong> ({user?.user?.profile?.grade})
          </span>
          <button className="btn btn-outline" onClick={logout}>Sign Out</button>
        </div>
      </header>

      <div className="dashboard-layout" style={{ margin: '16px' }}>
        {/* Sidebar */}
        <aside className="sidebar glass-panel" style={{ height: 'calc(100vh - 120px)', top: '16px' }}>
          <div style={{ marginBottom: '16px', paddingLeft: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Pupil Work Space</span>
          </div>
          <button className={`sidebar-nav-item btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <Grid size={18} /> Overview
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'catalog' ? 'active' : ''}`} onClick={() => setActiveTab('catalog')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <Bookmark size={18} /> Course Catalog
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'assignments' ? 'active' : ''}`} onClick={() => setActiveTab('assignments')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <ListTodo size={18} /> Homework tasks
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'progress' ? 'active' : ''}`} onClick={() => setActiveTab('progress')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <Award size={18} /> Progress & Certs
          </button>
        </aside>

        {/* Main Content Area */}
        <main className="main-content glass-panel" style={{ marginLeft: '24px', borderRadius: '16px' }}>
          {error && (
            <div style={{ padding: '16px', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger-color)', borderRadius: '8px', marginBottom: '24px', fontWeight: '500' }}>
              {error}
            </div>
          )}

          {success && (
            <div style={{ padding: '16px', backgroundColor: 'rgba(16, 185, 129, 0.1)', color: 'var(--success-color)', borderRadius: '8px', marginBottom: '24px', fontWeight: '500' }}>
              {success}
            </div>
          )}

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
              <div style={{ border: '4px solid var(--border-color)', borderTop: '4px solid var(--primary-color)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite' }}></div>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div>
                  <h1 className="page-title">My Registered Courses</h1>
                  <p className="page-subtitle">Track enrollments and complete skill logs.</p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
                    {enrolledCourses.length === 0 ? (
                      <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
                        <p style={{ marginBottom: '16px' }}>You are not enrolled in any courses yet.</p>
                        <button className="btn btn-primary" onClick={() => setActiveTab('catalog')}>Browse Course Catalog</button>
                      </div>
                    ) : (
                      enrolledCourses.map(c => (
                        <div key={c.id} className="glass-panel" style={{ padding: '24px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--accent-color)', background: 'var(--accent-glow)', padding: '4px 8px', borderRadius: '6px' }}>{c.code}</span>
                          <h2 style={{ fontSize: '1.2rem', marginTop: '12px', fontWeight: '700' }}>{c.name}</h2>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '8px 0 16px 0', minHeight: '40px' }}>{c.description}</p>
                          
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Status:</span>
                            <span className={`badge ${c.status === 'completed' ? 'badge-success' : 'badge-primary'}`} style={{ textTransform: 'capitalize' }}>{c.status}</span>
                          </div>

                          <div style={{ display: 'flex', gap: '12px' }}>
                            <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setSelectedCourseId(c.id); setActiveTab('progress'); }}>
                              Check Progress
                            </button>
                            <button className="btn btn-primary" onClick={() => handleViewCertificate(c.id)}>
                              Get Cert
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* COURSE CATALOG TAB */}
              {activeTab === 'catalog' && (
                <div>
                  <h1 className="page-title">Available Vocational Skills Catalog</h1>
                  <p className="page-subtitle">Enroll in new technical and practical classes to build skills.</p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
                    {availableCourses.length === 0 ? (
                      <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', gridColumn: '1 / -1', color: 'var(--text-muted)' }}>
                        All courses enrolled or catalog is currently empty.
                      </div>
                    ) : (
                      availableCourses.map(c => (
                        <div key={c.id} className="glass-panel" style={{ padding: '24px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--primary-color)', background: 'var(--primary-glow)', padding: '4px 8px', borderRadius: '6px' }}>{c.code}</span>
                          <h2 style={{ fontSize: '1.2rem', marginTop: '12px', fontWeight: '700' }}>{c.name}</h2>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '8px 0 16px 0', minHeight: '40px' }}>{c.description}</p>
                          
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}>
                            <span style={{ color: 'var(--text-muted)' }}>Duration:</span>
                            <span style={{ fontWeight: '600' }}>{c.duration}</span>
                          </div>

                          <button className="btn btn-primary" style={{ width: '100%' }} onClick={() => handleEnroll(c.id)}>
                            Enroll Course
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* HOMEWORK TASKS TAB */}
              {activeTab === 'assignments' && (
                <div>
                  <h1 className="page-title">My Assignment Tracker</h1>
                  <p className="page-subtitle">Track project deadlines and review grades.</p>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Course</th>
                          <th>Task Title</th>
                          <th>Deadline</th>
                          <th>Status</th>
                          <th>Grades Scored</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignments.length === 0 ? (
                          <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No assignments assigned yet.</td></tr>
                        ) : (
                          assignments.map(a => (
                            <tr key={a.id}>
                              <td>{a.course_name}</td>
                              <td style={{ fontWeight: '600' }}>{a.title}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                                  <Clock size={14} style={{ color: 'var(--text-muted)' }} />
                                  {a.due_date}
                                </div>
                              </td>
                              <td>
                                {a.submission_id ? (
                                  <span className="badge badge-success">Submitted</span>
                                ) : (
                                  <span className="badge badge-danger">Pending</span>
                                )}
                              </td>
                              <td>
                                {a.marks_obtained !== null ? (
                                  <div style={{ fontWeight: 'bold', color: 'var(--success-color)' }}>
                                    {a.marks_obtained} / {a.max_marks}
                                    <small style={{ display: 'block', color: 'var(--text-secondary)', fontWeight: 'normal', fontSize: '0.75rem' }}>Feedback: {a.feedback || 'None'}</small>
                                  </div>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{a.submission_id ? 'Awaiting Grading' : 'N/A'}</span>
                                )}
                              </td>
                              <td>
                                {!a.submission_id ? (
                                  <button className="btn btn-primary" onClick={() => setSubmittingAssignment(a)} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                                    Submit
                                  </button>
                                ) : (
                                  <button className="btn btn-outline" onClick={() => setSubmittingAssignment(a)} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                                    Update Work
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PROGRESS TAB */}
              {activeTab === 'progress' && (
                <div>
                  <h1 className="page-title">Performance Analytics</h1>
                  <p className="page-subtitle">Detailed assessment logs and school attendance summaries.</p>

                  {enrolledCourses.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>Enroll in courses to view progress tracking.</p>
                  ) : (
                    <div>
                      <div className="form-group" style={{ maxWidth: '320px', marginBottom: '32px' }}>
                        <label>Select Course</label>
                        <select className="form-control" value={selectedCourseId} onChange={e => setSelectedCourseId(e.target.value)}>
                          {enrolledCourses.map(c => (
                            <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                          ))}
                        </select>
                      </div>

                      {progress && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
                          {/* Attendance Stat Panel */}
                          <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '700' }}>Attendance Rate</h3>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '140px', width: '100%', position: 'relative' }}>
                              <div style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'center', 
                                width: '120px', 
                                height: '120px', 
                                borderRadius: '50%', 
                                border: '8px solid var(--border-color)', 
                                borderTopColor: progress.attendanceRate >= 75 ? 'var(--success-color)' : 'var(--warning-color)',
                                fontSize: '1.5rem',
                                fontWeight: '800'
                              }}>
                                {progress.attendanceRate}%
                              </div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Classes Attended:</span>
                                <strong style={{ color: 'var(--text-primary)' }}>{progress.presentClasses}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Late Arrivals:</span>
                                <strong style={{ color: 'var(--text-primary)' }}>{progress.lateClasses}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span>Total Sessions Logged:</span>
                                <strong style={{ color: 'var(--text-primary)' }}>{progress.totalClasses}</strong>
                              </div>
                            </div>
                          </div>

                          {/* Skill Mark Sheet */}
                          <div className="glass-panel" style={{ padding: '24px' }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '16px' }}>Curriculum Skills Evaluation</h3>
                            <div className="table-container">
                              <table className="data-table">
                                <thead>
                                  <tr>
                                    <th>Skill Element</th>
                                    <th>Score Scored</th>
                                    <th>Status</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {progress.marks.length === 0 ? (
                                    <tr><td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No skill marks logged by the teacher yet.</td></tr>
                                  ) : (
                                    progress.marks.map((m, idx) => (
                                      <tr key={idx}>
                                        <td style={{ fontWeight: '600' }}>{m.skill_name}</td>
                                        <td style={{ fontWeight: 'bold' }}>{m.marks}%</td>
                                        <td>
                                          {m.marks >= 50 ? (
                                            <span className="badge badge-success">Passed</span>
                                          ) : (
                                            <span className="badge badge-danger">Re-assess</span>
                                          )}
                                        </td>
                                      </tr>
                                    ))
                                  )}
                                </tbody>
                              </table>
                            </div>

                            {activeCourse && (
                              <button 
                                className="btn btn-primary" 
                                style={{ width: '100%', marginTop: '16px', gap: '8px' }}
                                onClick={() => handleViewCertificate(selectedCourseId)}
                              >
                                <Award size={16} /> Request Course Completion Certificate
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* SUBMIT ASSIGNMENT MODAL */}
      {submittingAssignment && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '550px' }}>
            <h2 style={{ marginBottom: '12px', fontWeight: '700' }}>Submit Assignment Task</h2>
            <div style={{ padding: '12px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', marginBottom: '20px', fontSize: '0.9rem' }}>
              <strong>{submittingAssignment.title}</strong>
              <p style={{ color: 'var(--text-secondary)', marginTop: '4px' }}>{submittingAssignment.description}</p>
            </div>

            <form onSubmit={handleSubmitAssignment}>
              <div className="form-group">
                <label>Submit Details / Text Answers</label>
                <textarea 
                  className="form-control" 
                  value={submissionText} 
                  onChange={e => setSubmissionText(e.target.value)} 
                  placeholder="Type your submission answers, URLs, or notes here..." 
                  style={{ minHeight: '140px', resize: 'vertical' }}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setSubmittingAssignment(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Now</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CERTIFICATE LIGHTBOX */}
      {activeCertificate && (
        <div className="modal-overlay" onClick={() => setActiveCertificate(null)}>
          <div style={{ width: '100%', maxWidth: '720px' }} onClick={e => e.stopPropagation()}>
            <div className="certificate-preview">
              <div className="certificate-header">Certificate of Competency</div>
              <div className="certificate-sub">Vocational Training Authority and School System</div>
              
              <div style={{ margin: '32px 0' }}>
                <div className="certificate-recipient-label">This certificate is proudly awarded to</div>
                <div className="certificate-recipient-name">{activeCertificate.student_name}</div>
                <div className="certificate-text">
                  who has successfully completed the curriculum requirements, coursework, and practical training evaluation for the course
                  <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#1e1b4b', marginTop: '12px' }}>
                    {activeCertificate.course_name} ({activeCertificate.course_code})
                  </div>
                  offered at <strong>{activeCertificate.school_name || 'Vocational College'}</strong>.
                </div>
              </div>

              <div className="certificate-details">
                <div className="certificate-sign">
                  <div style={{ fontStyle: 'italic', fontFamily: 'Cursive, serif', color: '#0f172a' }}>Director General</div>
                  <div className="certificate-sign-line">Authorized Signature</div>
                </div>

                <div className="certificate-badge-seal">
                  OFFICIAL SEAL
                </div>

                <div className="certificate-sign" style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '0.85rem' }}>No: {activeCertificate.certificate_number}</div>
                  <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Issued Date: {activeCertificate.issue_date}</div>
                </div>
              </div>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '16px' }}>
              <button className="btn btn-primary" onClick={() => window.print()}>Print Certificate</button>
              <button className="btn btn-secondary" onClick={() => setActiveCertificate(null)} style={{ marginLeft: '12px' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
