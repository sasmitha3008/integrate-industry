const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, '..', 'database.db');
const schemaPath = path.join(__dirname, '..', 'schema.sql');

// Initialize SQLite database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    initializeDatabase();
  }
});

// Run SQL commands in schema.sql if tables are not initialized
function initializeDatabase() {
  db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", (err, row) => {
    if (err) {
      console.error('Error checking schema:', err.message);
      return;
    }

    if (!row) {
      console.log('Database not initialized. Running schema setup...');
      const schemaSql = fs.readFileSync(schemaPath, 'utf8');
      
      // Execute the schema using db.exec to handle multiple queries
      db.exec(schemaSql, (err) => {
        if (err) {
          console.error('Error initializing schema:', err.message);
        } else {
          console.log('Schema initialized successfully.');
          insertMockData();
        }
      });
    } else {
      console.log('Database tables already exist.');
    }
  });
}

// Optional Mock Data for Testing
function insertMockData() {
  console.log('Inserting default mock data...');
  const bcrypt = require('bcryptjs');
  const salt = bcrypt.genSaltSync(10);
  
  const adminPass = bcrypt.hashSync('admin123', salt);
  const teacherPass = bcrypt.hashSync('teacher123', salt);
  const studentPass = bcrypt.hashSync('student123', salt);

  db.serialize(() => {
    // 1. Insert Users
    db.run("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)", ['admin', 'admin@system.com', adminPass, 'admin']);
    db.run("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)", ['teacher', 'teacher@school.com', teacherPass, 'teacher']);
    db.run("INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)", ['student', 'student@school.com', studentPass, 'student']);

    // 2. Insert Schools
    db.run("INSERT INTO schools (name, location, contact) VALUES (?, ?, ?)", ['Central Vocational College', 'Colombo, LK', '+94 11 234 5678']);

    // Link teacher & student
    db.run("INSERT INTO teachers (user_id, school_id, name, specialization, contact) VALUES (2, 1, 'Mr. Wickramasinghe', 'Electrical & Robotics', '+94 77 123 4567')");
    db.run("INSERT INTO students (user_id, school_id, name, grade, date_of_birth) VALUES (3, 1, 'Sasmitha Bandara', 'Grade 11', '2010-05-15')");

    // 3. Insert Courses
    db.run("INSERT INTO courses (name, code, description, duration) VALUES (?, ?, ?, ?)", ['Introduction to Robotics', 'ROB-101', 'Basics of electronics, sensors, and programming microcontrollers.', '6 Months']);
    db.run("INSERT INTO courses (name, code, description, duration) VALUES (?, ?, ?, ?)", ['Carpentry & Furniture Design', 'CAR-101', 'Practical wood craftsmanship and modern furniture production methods.', '6 Months']);

    // 4. Insert Skills
    db.run("INSERT INTO skills (course_id, name, description) VALUES (1, 'Circuit Prototyping', 'Ability to wire prototype circuits on a breadboard.')");
    db.run("INSERT INTO skills (course_id, name, description) VALUES (1, 'Arduino Programming', 'Writing control scripts in C++ for Arduino microcontrollers.')");
    db.run("INSERT INTO skills (course_id, name, description) VALUES (2, 'Joint Crafting', 'Creating secure wood joints (dovetail, mortise and tenon).')");

    // 5. Enroll Student
    db.run("INSERT INTO enrollments (student_id, course_id, status) VALUES (1, 1, 'active')");

    // 6. Insert Mock Assignments
    db.run("INSERT INTO assignments (course_id, title, description, max_marks, due_date) VALUES (1, 'LED Blink Circuit', 'Create an Arduino circuit that blinks an LED in SOS Morse Code.', 100, '2026-07-20')");

    console.log('Mock data insertion finished.');
  });
}

// Promise wrapper for database operations
const query = {
  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  },
  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  },
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }
};

module.exports = {
  db,
  query
};
