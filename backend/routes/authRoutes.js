const express = require('express');
const authGuard = require('../middleware/authGuard');
const asyncHandler = require('../utils/asyncHandler');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/register', asyncHandler(authController.register));
router.post('/login', asyncHandler(authController.login));
router.get('/me', authGuard, asyncHandler(authController.getMe));

module.exports = router;
