const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { JWT_SECRET } = require('../middleware/auth');

// Register a new user and create student/teacher records if applicable
async function register(req, res) {
  const { username, email, password, role, name, schoolId, grade, dob, specialization, contact } = req.body;

  if (!username || !email || !password || !role || !name) {
    return res.status(400).json({ error: 'Username, email, password, role, and name are required.' });
  }

  if (!['admin', 'teacher', 'student'].includes(role)) {
    return res.status(400).json({ error: 'Invalid user role.' });
  }

  try {
    // 1. Check if user already exists
    const existingUser = await query.get('SELECT * FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists.' });
    }

    // 2. Hash Password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create User in Transaction-like operations
    const userResult = await query.run(
      'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, role]
    );
    const userId = userResult.id;

    // 4. Create Student or Teacher records
    if (role === 'student') {
      await query.run(
        'INSERT INTO students (user_id, school_id, name, grade, date_of_birth) VALUES (?, ?, ?, ?, ?)',
        [userId, schoolId || null, name, grade || 'Grade 10', dob || null]
      );
    } else if (role === 'teacher') {
      await query.run(
        'INSERT INTO teachers (user_id, school_id, name, specialization, contact) VALUES (?, ?, ?, ?, ?)',
        [userId, schoolId || null, name, specialization || '', contact || '']
      );
    }

    res.status(201).json({ message: 'User registered successfully.' });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Server error during registration.' });
  }
}

// User login
async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    // 1. Find User
    const user = await query.get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 2. Check Password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    // 3. Generate JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    // 4. Get Role Details
    let profileData = {};
    if (user.role === 'student') {
      profileData = await query.get(
        'SELECT s.*, sch.name as school_name FROM students s LEFT JOIN schools sch ON s.school_id = sch.id WHERE s.user_id = ?',
        [user.id]
      );
    } else if (user.role === 'teacher') {
      profileData = await query.get(
        'SELECT t.*, sch.name as school_name FROM teachers t LEFT JOIN schools sch ON t.school_id = sch.id WHERE t.user_id = ?',
        [user.id]
      );
    }

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile: profileData || null
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login.' });
  }
}

// Get logged-in user profile
async function getProfile(req, res) {
  try {
    const user = await query.get('SELECT id, username, email, role, status, created_at FROM users WHERE id = ?', [req.user.id]);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    let profileData = {};
    if (user.role === 'student') {
      profileData = await query.get(
        'SELECT s.*, sch.name as school_name FROM students s LEFT JOIN schools sch ON s.school_id = sch.id WHERE s.user_id = ?',
        [user.id]
      );
    } else if (user.role === 'teacher') {
      profileData = await query.get(
        'SELECT t.*, sch.name as school_name FROM teachers t LEFT JOIN schools sch ON t.school_id = sch.id WHERE t.user_id = ?',
        [user.id]
      );
    }

    res.json({
      ...user,
      profile: profileData || null
    });
  } catch (err) {
    console.error('Profile fetch error:', err);
    res.status(500).json({ error: 'Server error during profile fetch.' });
  }
}

module.exports = {
  register,
  login,
  getProfile
};
