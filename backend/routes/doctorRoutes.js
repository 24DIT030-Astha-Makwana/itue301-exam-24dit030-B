const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');
const doctorController = require('../controllers/doctorController');

const router = express.Router();

router.get('/', asyncHandler(doctorController.getDoctors));
router.get('/me', authGuard, authorize('doctor'), asyncHandler(doctorController.getMyDoctorProfile));
router.patch('/:id', authGuard, authorize('doctor'), asyncHandler(doctorController.toggleAvailability));

module.exports = router;
