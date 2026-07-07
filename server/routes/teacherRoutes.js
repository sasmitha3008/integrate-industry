const express = require('express');
const router = express.Router();
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const {
  getTeacherCourses,
  getTeacherStudents,
  markAttendance,
  getAttendance,
  gradeSkill,
  createAssignment,
  getSubmissions,
  gradeSubmission
} = require('../controllers/teacherController');

// All routes here are teacher only
router.use(authenticateJWT, authorizeRoles('teacher'));

router.get('/courses', getTeacherCourses);
router.get('/students', getTeacherStudents);

router.post('/attendance', markAttendance);
router.get('/attendance/:courseId/:date', getAttendance);

router.post('/marks', gradeSkill);

router.post('/assignments', createAssignment);
router.get('/submissions/:assignmentId', getSubmissions);
router.post('/submissions/grade', gradeSubmission);

module.exports = router;
