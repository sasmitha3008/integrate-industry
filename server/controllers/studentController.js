const { query } = require('../config/db');

// Helper to get student ID from user ID
async function getStudentId(userId) {
  const student = await query.get('SELECT id FROM students WHERE user_id = ?', [userId]);
  return student ? student.id : null;
}

// Get courses enrolled in
async function getEnrolledCourses(req, res) {
  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    const enrollments = await query.all(`
      SELECT e.id as enrollment_id, e.status, e.enrolled_at, e.completed_at, c.*
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      WHERE e.student_id = ?
    `, [studentId]);

    res.json(enrollments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Get courses available to enroll (excluding already enrolled)
async function getAvailableCourses(req, res) {
  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    const courses = await query.all(`
      SELECT * FROM courses 
      WHERE id NOT IN (SELECT course_id FROM enrollments WHERE student_id = ?)
    `, [studentId]);

    res.json(courses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Enroll in a course
async function enrollInCourse(req, res) {
  const { courseId } = req.body;
  if (!courseId) return res.status(400).json({ error: 'courseId is required.' });

  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    // Verify course exists
    const course = await query.get('SELECT id FROM courses WHERE id = ?', [courseId]);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    await query.run('INSERT INTO enrollments (student_id, course_id, status) VALUES (?, ?, ?)', [studentId, courseId, 'active']);
    res.status(201).json({ message: 'Enrolled in course successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Already enrolled or server error.' });
  }
}

// Get student progress statistics & marks for a course
async function getStudentProgress(req, res) {
  const { courseId } = req.params;
  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    const enrollment = await query.get('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment not found.' });

    // 1. Get marks for this course's skills
    const marks = await query.all(`
      SELECT m.marks, m.graded_at, s.name as skill_name
      FROM marks m
      JOIN skills s ON m.skill_id = s.id
      WHERE m.enrollment_id = ?
    `, [enrollment.id]);

    // 2. Get attendance rate
    const attendanceRecords = await query.all('SELECT status FROM attendance WHERE enrollment_id = ?', [enrollment.id]);
    const total = attendanceRecords.length;
    const present = attendanceRecords.filter(r => r.status === 'present').length;
    const late = attendanceRecords.filter(r => r.status === 'late').length;
    const attendanceRate = total > 0 ? ((present + late * 0.5) / total) * 100 : 100;

    res.json({
      attendanceRate: Math.round(attendanceRate),
      totalClasses: total,
      presentClasses: present,
      lateClasses: late,
      marks
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Get student assignments (with submissions status)
async function getStudentAssignments(req, res) {
  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    const assignments = await query.all(`
      SELECT a.*, c.name as course_name, s.id as submission_id, s.submission_text, s.marks_obtained, s.feedback, s.submitted_at
      FROM assignments a
      JOIN courses c ON a.course_id = c.id
      JOIN enrollments e ON c.id = e.course_id AND e.student_id = ?
      LEFT JOIN submissions s ON a.id = s.assignment_id AND s.student_id = ?
      ORDER BY a.due_date ASC
    `, [studentId, studentId]);

    res.json(assignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Submit assignment
async function submitAssignment(req, res) {
  const { assignmentId, submissionText } = req.body;
  if (!assignmentId || !submissionText) {
    return res.status(400).json({ error: 'assignmentId and submissionText are required.' });
  }

  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    await query.run(`
      INSERT INTO submissions (assignment_id, student_id, submission_text)
      VALUES (?, ?, ?)
      ON CONFLICT(assignment_id, student_id) DO UPDATE SET submission_text = excluded.submission_text, submitted_at = CURRENT_TIMESTAMP
    `, [assignmentId, studentId, submissionText]);

    res.json({ message: 'Assignment submitted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Generate or fetch course certificate
async function getCertificate(req, res) {
  const { courseId } = req.params;
  try {
    const studentId = await getStudentId(req.user.id);
    if (!studentId) return res.status(404).json({ error: 'Student record not found.' });

    const enrollment = await query.get('SELECT id, status FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
    if (!enrollment) return res.status(404).json({ error: 'Student is not enrolled in this course.' });

    // Check if certificate already exists
    let certificate = await query.get('SELECT * FROM certificates WHERE student_id = ? AND course_id = ?', [studentId, courseId]);

    if (!certificate) {
      // 1. Calculate eligibility: Check if student has average marks >= 50% across course skills, and has at least one grade entry
      const courseSkills = await query.all('SELECT id FROM skills WHERE course_id = ?', [courseId]);
      const gradedSkills = await query.all(`
        SELECT m.marks FROM marks m 
        JOIN skills s ON m.skill_id = s.id 
        WHERE m.enrollment_id = ? AND s.course_id = ?
      `, [enrollment.id, courseId]);

      if (courseSkills.length === 0 || gradedSkills.length < courseSkills.length) {
        return res.status(400).json({ error: 'Certificate unavailable. You must complete assessments for all skills in this course.' });
      }

      const totalMarks = gradedSkills.reduce((sum, item) => sum + item.marks, 0);
      const avg = totalMarks / gradedSkills.length;

      if (avg < 50) {
        return res.status(400).json({ error: `Certificate unavailable. Average mark (${Math.round(avg)}%) must be 50% or above.` });
      }

      // Generate a new certificate
      const certNum = `CERT-${courseId}-${studentId}-${Date.now().toString().slice(-6)}`;
      const issueDate = new Date().toISOString().split('T')[0];
      
      const insertResult = await query.run(`
        INSERT INTO certificates (student_id, course_id, certificate_number, issue_date)
        VALUES (?, ?, ?, ?)
      `, [studentId, courseId, certNum, issueDate]);

      // Update enrollment status to completed
      await query.run('UPDATE enrollments SET status = "completed", completed_at = CURRENT_TIMESTAMP WHERE id = ?', [enrollment.id]);

      certificate = {
        id: insertResult.id,
        student_id: studentId,
        course_id: courseId,
        certificate_number: certNum,
        issue_date: issueDate
      };
    }

    // Get extra details (course name, student name)
    const detailedCert = await query.get(`
      SELECT cert.*, c.name as course_name, c.code as course_code, s.name as student_name, sch.name as school_name
      FROM certificates cert
      JOIN courses c ON cert.course_id = c.id
      JOIN students s ON cert.student_id = s.id
      LEFT JOIN schools sch ON s.school_id = sch.id
      WHERE cert.id = ?
    `, [certificate.id]);

    res.json(detailedCert);
  } catch (err) {
    console.error('Error generating certificate:', err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getEnrolledCourses,
  getAvailableCourses,
  enrollInCourse,
  getStudentProgress,
  getStudentAssignments,
  submitAssignment,
  getCertificate
};
