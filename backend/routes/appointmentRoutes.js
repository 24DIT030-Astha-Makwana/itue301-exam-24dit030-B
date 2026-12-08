const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const asyncHandler = require('../utils/asyncHandler');
const appointmentController = require('../controllers/appointmentController');

const router = express.Router();

router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  asyncHandler(appointmentController.createAppointment),
);
router.get('/my', authGuard, authorize('patient'), asyncHandler(appointmentController.getMyAppointments));
router.patch('/:id/cancel', authGuard, authorize('patient'), asyncHandler(appointmentController.cancelAppointment));
router.patch('/:id/status', authGuard, authorize('doctor'), asyncHandler(appointmentController.updateAppointmentStatus));

module.exports = router;
