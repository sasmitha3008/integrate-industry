import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Calendar, CheckSquare, Award, BookOpen, Clock, Plus, 
  Send, User, GraduationCap, ChevronRight, FileText, CheckCircle
} from 'lucide-react';

export default function TeacherDashboard() {
  const { apiCall, logout, user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  
  // Lists
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);

  // Selections
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Attendance & marks grid values
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [markRecords, setMarkRecords] = useState({}); // student_id -> marks

  // Assignments & grading
  const [assignments, setAssignments] = useState([]);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [assignmentForm, setAssignmentForm] = useState({ title: '', description: '', maxMarks: 100, dueDate: '' });
  
  const [activeAssignmentId, setActiveAssignmentId] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [gradingSubmission, setGradingSubmission] = useState(null);
  const [gradingForm, setGradingForm] = useState({ marksObtained: '', feedback: '' });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const coursesData = await apiCall('/teacher/courses');
      const studentsData = await apiCall('/teacher/students');

      setCourses(coursesData);
      setStudents(studentsData);
      
      if (coursesData.length > 0) {
        setSelectedCourseId(coursesData[0].id);
      }
      setError('');
    } catch (err) {
      console.error(err);
      setError('Failed to fetch teacher dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Update skills dropdown when course changes
  const activeCourse = courses.find(c => c.id === parseInt(selectedCourseId));
  useEffect(() => {
    if (activeCourse && activeCourse.skills && activeCourse.skills.length > 0) {
      setSelectedSkillId(activeCourse.skills[0].id);
    } else {
      setSelectedSkillId('');
    }
  }, [selectedCourseId, courses]);

  // Load students for active course to mark attendance
  useEffect(() => {
    if (selectedCourseId) {
      // Find students enrolled in the selected course
      const enrolled = students.filter(s => s.course_id === parseInt(selectedCourseId));
      
      // Seed attendance records state
      setAttendanceRecords(enrolled.map(s => ({
        studentId: s.student_id,
        name: s.name,
        status: 'present',
        remarks: ''
      })));

      // Seed gradebook records state
      const seedMarks = {};
      enrolled.forEach(s => {
        seedMarks[s.student_id] = '';
      });
      setMarkRecords(seedMarks);
    }
  }, [selectedCourseId, students]);

  // Load assignments for active course
  const loadAssignments = async () => {
    if (!selectedCourseId) return;
    try {
      // We can fetch assignments by scanning assignments, for simplicity let's make an endpoint.
      // Wait, we can fetch student assignments or course assignments. In student controller we had course assignments, let's load all assignments if possible.
      // Wait, our backend schema is sqlite, let's query all assignments for this course.
      // We didn't create a specific teacher assignment list endpoint, but we can query it easily. Let's make an endpoint or fetch it.
      // Let's check: GET /api/student/assignments was available, let's write a quick teacher query.
      // Actually, we can fetch all assignments since they are associated with courses.
      const data = await apiCall(`/student/assignments`); // can filter or view. Or we can hit a course route.
      // Let's filter assignments by courseId
      const filtered = data.filter(a => a.course_id === parseInt(selectedCourseId));
      setAssignments(filtered);
    } catch (err) {
      console.error("Error loading assignments:", err);
    }
  };

  useEffect(() => {
    if (selectedCourseId && activeTab === 'assignments') {
      loadAssignments();
    }
  }, [selectedCourseId, activeTab]);

  const handleAttendanceChange = (studentId, field, value) => {
    setAttendanceRecords(prev => prev.map(rec => {
      if (rec.studentId === studentId) {
        return { ...rec, [field]: value };
      }
      return rec;
    }));
  };

  const handleMarkChange = (studentId, val) => {
    setMarkRecords(prev => ({
      ...prev,
      [studentId]: val
    }));
  };

  const submitAttendance = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await apiCall('/teacher/attendance', {
        method: 'POST',
        body: JSON.stringify({
          courseId: parseInt(selectedCourseId),
          date: attendanceDate,
          records: attendanceRecords
        })
      });
      setSuccess('Attendance submitted successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  const submitMarks = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      for (const studentId of Object.keys(markRecords)) {
        const markVal = markRecords[studentId];
        if (markVal !== '') {
          await apiCall('/teacher/marks', {
            method: 'POST',
            body: JSON.stringify({
              studentId: parseInt(studentId),
              courseId: parseInt(selectedCourseId),
              skillId: parseInt(selectedSkillId),
              marks: parseFloat(markVal)
            })
          });
        }
      }
      setSuccess('Practical skill grades submitted successfully.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await apiCall('/teacher/assignments', {
        method: 'POST',
        body: JSON.stringify({
          courseId: parseInt(selectedCourseId),
          title: assignmentForm.title,
          description: assignmentForm.description,
          maxMarks: parseInt(assignmentForm.maxMarks),
          dueDate: assignmentForm.dueDate
        })
      });
      setShowAssignmentModal(false);
      setAssignmentForm({ title: '', description: '', maxMarks: 100, dueDate: '' });
      setSuccess('Assignment launched.');
      loadAssignments();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleViewSubmissions = async (assignmentId) => {
    try {
      setActiveAssignmentId(assignmentId);
      const data = await apiCall(`/teacher/submissions/${assignmentId}`);
      setSubmissions(data);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGradeSubmission = async (e) => {
    e.preventDefault();
    try {
      await apiCall('/teacher/submissions/grade', {
        method: 'POST',
        body: JSON.stringify({
          submissionId: gradingSubmission.id,
          marksObtained: parseFloat(gradingForm.marksObtained),
          feedback: gradingForm.feedback
        })
      });
      setGradingSubmission(null);
      setGradingForm({ marksObtained: '', feedback: '' });
      handleViewSubmissions(activeAssignmentId);
      setSuccess('Graded student submission successfully.');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Navbar */}
      <header className="navbar glass-panel" style={{ borderRadius: '0 0 16px 16px', margin: '0 16px' }}>
        <div className="navbar-brand">
          <GraduationCap size={28} />
          <span>VTM Teacher Terminal</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Welcome, <strong>{user?.user?.profile?.name || user?.user?.username}</strong> ({user?.user?.profile?.specialization})
          </span>
          <button className="btn btn-outline" onClick={logout}>Sign Out</button>
        </div>
      </header>

      <div className="dashboard-layout" style={{ margin: '16px' }}>
        {/* Sidebar */}
        <aside className="sidebar glass-panel" style={{ height: 'calc(100vh - 120px)', top: '16px' }}>
          <div style={{ marginBottom: '16px', paddingLeft: '8px' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Instructor Tasks</span>
          </div>
          <button className={`sidebar-nav-item btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <BookOpen size={18} /> Overview
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveTab('attendance')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <Calendar size={18} /> Daily Attendance
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'gradebook' ? 'active' : ''}`} onClick={() => setActiveTab('gradebook')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <Award size={18} /> Skill Gradebook
          </button>
          <button className={`sidebar-nav-item btn ${activeTab === 'assignments' ? 'active' : ''}`} onClick={() => setActiveTab('assignments')} style={{ background: 'none', border: 'none', width: '100%', justifyContent: 'flex-start' }}>
            <FileText size={18} /> Assignments
          </button>
        </aside>

        {/* Main Panel */}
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
              {/* Tab Selector Course Banner */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '6px' }}>Active Class Session</label>
                  <select 
                    className="form-control" 
                    value={selectedCourseId} 
                    onChange={e => setSelectedCourseId(e.target.value)} 
                    style={{ width: '320px' }}
                  >
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>{c.code} - {c.name}</option>
                    ))}
                  </select>
                </div>
                {activeCourse && (
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Duration: </span>
                    <strong style={{ fontSize: '0.9rem' }}>{activeCourse.duration}</strong>
                  </div>
                )}
              </div>

              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div>
                  <h1 className="page-title">Classroom Overview</h1>
                  <p className="page-subtitle">View enrolled students and track course requirements.</p>

                  <h2 style={{ fontSize: '1.2rem', marginBottom: '16px', fontWeight: '700' }}>Enrolled Students</h2>
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Student Name</th>
                          <th>Grade Level</th>
                          <th>Email</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.filter(s => s.course_id === parseInt(selectedCourseId)).length === 0 ? (
                          <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No students enrolled in this course yet.</td></tr>
                        ) : (
                          students.filter(s => s.course_id === parseInt(selectedCourseId)).map(s => (
                            <tr key={s.student_id}>
                              <td style={{ fontWeight: '600' }}>{s.name}</td>
                              <td>{s.grade}</td>
                              <td>{s.email}</td>
                              <td>
                                <button className="btn btn-outline" onClick={() => { setSelectedCourseId(s.course_id); setActiveTab('attendance'); }} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                                  View Logs
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ATTENDANCE TAB */}
              {activeTab === 'attendance' && (
                <div>
                  <h1 className="page-title">Attendance Logger</h1>
                  <p className="page-subtitle">Track student daily participation for vocational activities.</p>

                  <form onSubmit={submitAttendance}>
                    <div className="form-group" style={{ maxWidth: '240px', marginBottom: '24px' }}>
                      <label>Class Date</label>
                      <input 
                        type="date" 
                        className="form-control" 
                        value={attendanceDate} 
                        onChange={e => setAttendanceDate(e.target.value)} 
                        required 
                      />
                    </div>

                    <div className="table-container">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Status Selection</th>
                            <th>Remarks / Log Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendanceRecords.length === 0 ? (
                            <tr><td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No students enrolled in this course.</td></tr>
                          ) : (
                            attendanceRecords.map(rec => (
                              <tr key={rec.studentId}>
                                <td style={{ fontWeight: '600' }}>{rec.name}</td>
                                <td>
                                  <select 
                                    className="form-control" 
                                    value={rec.status} 
                                    onChange={e => handleAttendanceChange(rec.studentId, 'status', e.target.value)}
                                    style={{ maxWidth: '160px' }}
                                  >
                                    <option value="present">Present</option>
                                    <option value="absent">Absent</option>
                                    <option value="late">Late Arrival</option>
                                  </select>
                                </td>
                                <td>
                                  <input 
                                    type="text" 
                                    className="form-control" 
                                    placeholder="Add notes..." 
                                    value={rec.remarks} 
                                    onChange={e => handleAttendanceChange(rec.studentId, 'remarks', e.target.value)}
                                  />
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {attendanceRecords.length > 0 && (
                      <button type="submit" className="btn btn-primary" style={{ gap: '8px' }}>
                        <CheckSquare size={16} /> Save Attendance Sheet
                      </button>
                    )}
                  </form>
                </div>
              )}

              {/* GRADEBOOK TAB */}
              {activeTab === 'gradebook' && (
                <div>
                  <h1 className="page-title">Skill Gradebook</h1>
                  <p className="page-subtitle">Input student performance marks for individual module curriculum skills.</p>

                  <form onSubmit={submitMarks}>
                    <div className="form-group" style={{ maxWidth: '320px', marginBottom: '24px' }}>
                      <label>Target Skill Element</label>
                      <select 
                        className="form-control" 
                        value={selectedSkillId} 
                        onChange={e => setSelectedSkillId(e.target.value)}
                        required
                      >
                        {activeCourse?.skills && activeCourse.skills.length > 0 ? (
                          activeCourse.skills.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))
                        ) : (
                          <option value="">No skills defined for this course</option>
                        )}
                      </select>
                    </div>

                    <div className="table-container">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Student Name</th>
                            <th>Grades / Marks Obtained (Max 100)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendanceRecords.length === 0 ? (
                            <tr><td colSpan="2" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No student records.</td></tr>
                          ) : (
                            attendanceRecords.map(rec => (
                              <tr key={rec.studentId}>
                                <td style={{ fontWeight: '600' }}>{rec.name}</td>
                                <td>
                                  <input 
                                    type="number" 
                                    className="form-control" 
                                    placeholder="Type score (e.g. 85)"
                                    min="0" 
                                    max="100" 
                                    value={markRecords[rec.studentId] || ''} 
                                    onChange={e => handleMarkChange(rec.studentId, e.target.value)}
                                    style={{ maxWidth: '160px' }}
                                  />
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {attendanceRecords.length > 0 && selectedSkillId && (
                      <button type="submit" className="btn btn-primary" style={{ gap: '8px' }}>
                        <Send size={16} /> Save Practical Grades
                      </button>
                    )}
                  </form>
                </div>
              )}

              {/* ASSIGNMENTS TAB */}
              {activeTab === 'assignments' && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <div>
                      <h1 className="page-title">Practical Assignments</h1>
                      <p className="page-subtitle" style={{ marginBottom: 0 }}>Assign tasks, homework, and review student outputs.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowAssignmentModal(true)}>
                      <Plus size={16} /> Create Task
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '32px' }}>
                    {/* Left Pane: Assignments List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Active Tasks</span>
                      {assignments.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No assignments created yet.</p>
                      ) : (
                        assignments.map(a => (
                          <div 
                            key={a.id} 
                            onClick={() => handleViewSubmissions(a.id)}
                            className={`glass-panel interactive-card ${activeAssignmentId === a.id ? 'active' : ''}`} 
                            style={{ 
                              padding: '16px', 
                              borderLeft: activeAssignmentId === a.id ? '4px solid var(--primary-color)' : '1px solid var(--border-color)',
                              backgroundColor: activeAssignmentId === a.id ? 'var(--primary-glow)' : 'var(--bg-secondary)' 
                            }}
                          >
                            <h3 style={{ fontSize: '1rem', fontWeight: '700' }}>{a.title}</h3>
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{a.description}</p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '12px', color: 'var(--text-muted)' }}>
                              <span>Max Marks: {a.max_marks}</span>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Clock size={12}/> Due: {a.due_date}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Right Pane: Submissions Detail */}
                    <div className="glass-panel" style={{ padding: '24px', backgroundColor: 'var(--bg-secondary)' }}>
                      <h2 style={{ fontSize: '1.1rem', marginBottom: '16px', fontWeight: '700' }}>Student Submissions</h2>
                      {activeAssignmentId === null ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '240px', color: 'var(--text-muted)' }}>
                          <FileText size={32} style={{ marginBottom: '12px' }} />
                          <p style={{ fontSize: '0.9rem' }}>Select an assignment to view and grade pupil submissions.</p>
                        </div>
                      ) : (
                        <div className="table-container">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Student</th>
                                <th>Submitted Work</th>
                                <th>Score</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {submissions.length === 0 ? (
                                <tr><td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No submissions yet.</td></tr>
                              ) : (
                                submissions.map(sub => (
                                  <tr key={sub.id}>
                                    <td style={{ fontWeight: '600' }}>{sub.student_name}</td>
                                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '200px', textOverflow: 'ellipsis', whiteSpace: 'nowrap', overflow: 'hidden' }}>{sub.submission_text}</td>
                                    <td>
                                      {sub.marks_obtained !== null ? (
                                        <span className="badge badge-success" style={{ fontWeight: 'bold' }}>{sub.marks_obtained}%</span>
                                      ) : (
                                        <span className="badge badge-warning">Ungraded</span>
                                      )}
                                    </td>
                                    <td>
                                      <button 
                                        className="btn btn-outline" 
                                        onClick={() => { setGradingSubmission(sub); setGradingForm({ marksObtained: sub.marks_obtained || '', feedback: sub.feedback || '' }); }} 
                                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                      >
                                        {sub.marks_obtained !== null ? 'Re-grade' : 'Grade'}
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* CREATE ASSIGNMENT MODAL */}
      {showAssignmentModal && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content">
            <h2 style={{ marginBottom: '20px', fontWeight: '700' }}>New Assignment Task</h2>
            <form onSubmit={handleCreateAssignment}>
              <div className="form-group">
                <label>Assignment Title</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={assignmentForm.title} 
                  onChange={e => setAssignmentForm({ ...assignmentForm, title: e.target.value })} 
                  placeholder="e.g. Robot wiring layout drawing" 
                  required 
                />
              </div>
              <div className="form-group">
                <label>Description & Requirements</label>
                <textarea 
                  className="form-control" 
                  value={assignmentForm.description} 
                  onChange={e => setAssignmentForm({ ...assignmentForm, description: e.target.value })} 
                  placeholder="Details of task..." 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Max Marks</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={assignmentForm.maxMarks} 
                    onChange={e => setAssignmentForm({ ...assignmentForm, maxMarks: e.target.value })} 
                    min="1" 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>Due Date</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={assignmentForm.dueDate} 
                    onChange={e => setAssignmentForm({ ...assignmentForm, dueDate: e.target.value })} 
                    required 
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignmentModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Publish Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GRADING MODAL */}
      {gradingSubmission && (
        <div className="modal-overlay">
          <div className="glass-panel modal-content" style={{ maxWidth: '550px' }}>
            <h2 style={{ marginBottom: '20px', fontWeight: '700' }}>Grade Submission</h2>
            
            <div style={{ padding: '16px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', marginBottom: '20px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>Submitted Work:</span>
              <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>{gradingSubmission.submission_text}</p>
            </div>

            <form onSubmit={handleGradeSubmission}>
              <div className="form-group">
                <label>Marks Scored</label>
                <input 
                  type="number" 
                  className="form-control" 
                  value={gradingForm.marksObtained} 
                  onChange={e => setGradingForm({ ...gradingForm, marksObtained: e.target.value })} 
                  placeholder="e.g. 90" 
                  min="0"
                  max="100"
                  required 
                />
              </div>
              <div className="form-group">
                <label>Instructor Feedback</label>
                <textarea 
                  className="form-control" 
                  value={gradingForm.feedback} 
                  onChange={e => setGradingForm({ ...gradingForm, feedback: e.target.value })} 
                  placeholder="Provide recommendations..." 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setGradingSubmission(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Grade</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
