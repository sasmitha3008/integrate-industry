const express = require('express');
const router = express.Router();
const { authenticateJWT, authorizeRoles } = require('../middleware/auth');
const {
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
} = require('../controllers/adminController');

// All routes here are admin only
router.use(authenticateJWT, authorizeRoles('admin'));

router.get('/schools', getSchools);
router.post('/schools', createSchool);

router.get('/teachers', getTeachers);
router.get('/students', getStudents);

router.get('/courses', getCourses);
router.post('/courses', createCourse);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

router.post('/skills', addSkill);

router.get('/stats', getDashboardStats);

module.exports = router;
