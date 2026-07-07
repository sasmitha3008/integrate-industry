const { query } = require('../config/db');
const bcrypt = require('bcryptjs');

// Schools
async function getSchools(req, res) {
  try {
    const schools = await query.all('SELECT * FROM schools ORDER BY name ASC');
    res.json(schools);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createSchool(req, res) {
  const { name, location, contact } = req.body;
  if (!name || !location) return res.status(400).json({ error: 'Name and location are required.' });
  try {
    const result = await query.run('INSERT INTO schools (name, location, contact) VALUES (?, ?, ?)', [name, location, contact]);
    res.status(201).json({ id: result.id, name, location, contact });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Teachers
async function getTeachers(req, res) {
  try {
    const teachers = await query.all(`
      SELECT t.*, u.username, u.email, s.name as school_name 
      FROM teachers t 
      JOIN users u ON t.user_id = u.id 
      LEFT JOIN schools s ON t.school_id = s.id
      ORDER BY t.name ASC
    `);
    res.json(teachers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Students
async function getStudents(req, res) {
  try {
    const students = await query.all(`
      SELECT st.*, u.username, u.email, s.name as school_name 
      FROM students st 
      JOIN users u ON st.user_id = u.id 
      LEFT JOIN schools s ON st.school_id = s.id
      ORDER BY st.name ASC
    `);
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Courses
async function getCourses(req, res) {
  try {
    const courses = await query.all('SELECT * FROM courses ORDER BY name ASC');
    // For each course, fetch associated skills
    const coursesWithSkills = await Promise.all(courses.map(async (c) => {
      const skills = await query.all('SELECT * FROM skills WHERE course_id = ?', [c.id]);
      return { ...c, skills };
    }));
    res.json(coursesWithSkills);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function createCourse(req, res) {
  const { name, code, description, duration, skills } = req.body;
  if (!name || !code) return res.status(400).json({ error: 'Name and code are required.' });
  try {
    // Check code uniqueness
    const existing = await query.get('SELECT id FROM courses WHERE code = ?', [code]);
    if (existing) return res.status(400).json({ error: 'Course code already exists.' });

    const result = await query.run(
      'INSERT INTO courses (name, code, description, duration) VALUES (?, ?, ?, ?)',
      [name, code, description, duration]
    );
    const courseId = result.id;

    // Add Skills if provided
    if (skills && Array.isArray(skills)) {
      for (const skillName of skills) {
        if (skillName.trim()) {
          await query.run('INSERT INTO skills (course_id, name) VALUES (?, ?)', [courseId, skillName.trim()]);
        }
      }
    }

    res.status(201).json({ id: courseId, name, code, description, duration });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function updateCourse(req, res) {
  const { id } = req.params;
  const { name, code, description, duration, skills } = req.body;
  try {
    await query.run(
      'UPDATE courses SET name = ?, code = ?, description = ?, duration = ? WHERE id = ?',
      [name, code, description, duration, id]
    );

    // Delete old skills and add new ones (simple replacement pattern for ease of CRUD)
    if (skills && Array.isArray(skills)) {
      await query.run('DELETE FROM skills WHERE course_id = ?', [id]);
      for (const skillName of skills) {
        if (skillName.trim()) {
          await query.run('INSERT INTO skills (course_id, name) VALUES (?, ?)', [id, skillName.trim()]);
        }
      }
    }

    res.json({ message: 'Course updated successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function deleteCourse(req, res) {
  const { id } = req.params;
  try {
    await query.run('DELETE FROM courses WHERE id = ?', [id]);
    res.json({ message: 'Course deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Add Skill to course
async function addSkill(req, res) {
  const { courseId, name, description } = req.body;
  if (!courseId || !name) return res.status(400).json({ error: 'courseId and name are required.' });
  try {
    const result = await query.run('INSERT INTO skills (course_id, name, description) VALUES (?, ?, ?)', [courseId, name, description]);
    res.status(201).json({ id: result.id, courseId, name, description });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Admin stats
async function getDashboardStats(req, res) {
  try {
    const schoolsCount = await query.get('SELECT COUNT(*) as count FROM schools');
    const teachersCount = await query.get('SELECT COUNT(*) as count FROM teachers');
    const studentsCount = await query.get('SELECT COUNT(*) as count FROM students');
    const coursesCount = await query.get('SELECT COUNT(*) as count FROM courses');
    const enrollmentsCount = await query.get('SELECT COUNT(*) as count FROM enrollments');
    const attendanceStats = await query.all(`
      SELECT status, COUNT(*) as count 
      FROM attendance 
      GROUP BY status
    `);
    
    // Average marks across all student skills
    const avgMarks = await query.get('SELECT AVG(marks) as avg FROM marks');

    res.json({
      schools: schoolsCount.count,
      teachers: teachersCount.count,
      students: studentsCount.count,
      courses: coursesCount.count,
      enrollments: enrollmentsCount.count,
      avgMarks: avgMarks.avg ? parseFloat(avgMarks.avg.toFixed(2)) : 0,
      attendance: attendanceStats
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  getSchools,
  createSchool,
  getTeachers,
  getStudents,
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse,
  addSkill,
  getDashboardStats
};
