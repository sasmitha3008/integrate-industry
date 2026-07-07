const express = require('express');
const router = express.Router();
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const {
  getEnrolledCourses,
  getAvailableCourses,
  enrollInCourse,
  getStudentProgress,
  getStudentAssignments,
  submitAssignment,
  getCertificate
} = require('../controllers/studentController');

// All routes here are student only
router.use(authenticateJWT, authorizeRoles('student'));

router.get('/courses/enrolled', getEnrolledCourses);
router.get('/courses/available', getAvailableCourses);
router.post('/courses/enroll', enrollInCourse);

router.get('/progress/:courseId', getStudentProgress);

router.get('/assignments', getStudentAssignments);
router.post('/assignments/submit', submitAssignment);

router.get('/certificate/:courseId', getCertificate);

module.exports = router;
