const express = require('express');
const router = express.Router();
const { register, login, getProfile } = require('../controllers/authController');
const { getSchools } = require('../controllers/adminController');
const { authenticateJWT } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.get('/profile', authenticateJWT, getProfile);
router.get('/schools', getSchools);

module.exports = router;
