const { query } = require('../config/db');

// Get teacher profile & info
async function getProfileInfo(teacherUserId) {
  return await query.get('SELECT * FROM teachers WHERE user_id = ?', [teacherUserId]);
}

// Get courses
async function getTeacherCourses(req, res) {
  try {
    const courses = await query.all('SELECT * FROM courses');
    const coursesWithSkills = await Promise.all(courses.map(async (c) => {
      const skills = await query.all('SELECT * FROM skills WHERE course_id = ?', [c.id]);
      return { ...c, skills };
    }));
    res.json(coursesWithSkills);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Get students in the same school as the teacher
async function getTeacherStudents(req, res) {
  try {
    const teacher = await getProfileInfo(req.user.id);
    if (!teacher) return res.status(404).json({ error: 'Teacher record not found.' });

    // Fetch students in teacher's school, including enrollment info
    const students = await query.all(`
      SELECT s.id as student_id, s.name, s.grade, u.email, e.course_id, e.id as enrollment_id, c.name as course_name
      FROM students s
      JOIN users u ON s.user_id = u.id
      LEFT JOIN enrollments e ON s.id = e.student_id
      LEFT JOIN courses c ON e.course_id = c.id
      WHERE s.school_id = ?
    `, [teacher.school_id]);

    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Mark attendance
async function markAttendance(req, res) {
  const { courseId, date, records } = req.body; // records: [{ studentId, status, remarks }]
  if (!courseId || !date || !records || !Array.isArray(records)) {
    return res.status(400).json({ error: 'courseId, date, and records list are required.' });
  }

  try {
    for (const record of records) {
      const { studentId, status, remarks } = record;
      // 1. Find enrollment
      const enrollment = await query.get('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
      if (enrollment) {
        // 2. Insert or replace attendance (UPSERT logic for SQLite)
        await query.run(`
          INSERT INTO attendance (enrollment_id, date, status, remarks)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(enrollment_id, date) DO UPDATE SET status = excluded.status, remarks = excluded.remarks
        `, [enrollment.id, date, status, remarks || '']);
      }
    }
    res.json({ message: 'Attendance marked successfully.' });
  } catch (err) {
    console.error('Error marking attendance:', err);
    res.status(500).json({ error: err.message });
  }
}

// Get attendance logs
async function getAttendance(req, res) {
  const { courseId, date } = req.params;
  try {
    const logs = await query.all(`
      SELECT s.id as student_id, s.name as student_name, a.status, a.remarks, a.date
      FROM attendance a
      JOIN enrollments e ON a.enrollment_id = e.id
      JOIN students s ON e.student_id = s.id
      WHERE e.course_id = ? AND a.date = ?
    `, [courseId, date]);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Enter Grade/Mark for a Skill
async function gradeSkill(req, res) {
  const { studentId, courseId, skillId, marks } = req.body;
  if (!studentId || !courseId || !skillId || marks === undefined) {
    return res.status(400).json({ error: 'studentId, courseId, skillId, and marks are required.' });
  }

  try {
    // 1. Get enrollment
    const enrollment = await query.get('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?', [studentId, courseId]);
    if (!enrollment) return res.status(404).json({ error: 'Enrollment record not found for student in this course.' });

    // 2. UPSERT marks
    await query.run(`
      INSERT INTO marks (enrollment_id, skill_id, marks, graded_by)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(enrollment_id, skill_id) DO UPDATE SET marks = excluded.marks, graded_by = excluded.graded_by
    `, [enrollment.id, skillId, marks, req.user.id]);

    res.json({ message: 'Marks submitted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Create assignment
async function createAssignment(req, res) {
  const { courseId, title, description, maxMarks, dueDate } = req.body;
  if (!courseId || !title) return res.status(400).json({ error: 'courseId and title are required.' });
  try {
    const result = await query.run(`
      INSERT INTO assignments (course_id, title, description, max_marks, due_date)
      VALUES (?, ?, ?, ?, ?)
    `, [courseId, title, description, maxMarks || 100, dueDate]);
    res.status(201).json({ id: result.id, message: 'Assignment created successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// View submissions for an assignment
async function getSubmissions(req, res) {
  const { assignmentId } = req.params;
  try {
    const submissions = await query.all(`
      SELECT sub.*, s.name as student_name, u.email as student_email
      FROM submissions sub
      JOIN students s ON sub.student_id = s.id
      JOIN users u ON s.user_id = u.id
      WHERE sub.assignment_id = ?
    `, [assignmentId]);
    res.json(submissions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Grade submission
async function gradeSubmission(req, res) {
  const { submissionId, marksObtained, feedback } = req.body;
  if (!submissionId || marksObtained === undefined) {
    return res.status(400).json({ error: 'submissionId and marksObtained are required.' });
  }
  try {
    await query.run(`
      UPDATE submissions
      SET marks_obtained = ?, feedback = ?, graded_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [marksObtained, feedback || '', submissionId]);
    res.json({ message: 'Submission graded successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getTeacherCourses,
  getTeacherStudents,
  markAttendance,
  getAttendance,
  gradeSkill,
  createAssignment,
  getSubmissions,
  gradeSubmission
};
