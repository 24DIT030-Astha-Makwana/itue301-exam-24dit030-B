const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');
const doctorController = require('../controllers/doctorController');

const router = express.Router();

router.get('/', asyncHandler(doctorController.getDoctors));
router.patch('/:id', authGuard, authorize('doctor'), asyncHandler(doctorController.toggleAvailability));

module.exports = router;
