const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { login, getMe, updateProfile, changePassword } = require('../controllers/authController');

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: { success: false, message: 'Too many login attempts, try again later' } });

router.post('/login', loginLimiter, login);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateProfile);
router.patch('/me/password', protect, changePassword);

module.exports = router;
