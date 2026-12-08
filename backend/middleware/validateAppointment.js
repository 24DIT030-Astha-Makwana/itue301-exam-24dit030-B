const mongoose = require('mongoose');
const { TIME_SLOTS } = require('../utils/appointmentRules');

function reject(res, message) {
  return res.status(400).json({ success: false, message });
}

function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (typeof doctorId !== 'string' || !mongoose.isValidObjectId(doctorId)) {
    return reject(res, 'doctorId must be a valid MongoDB ObjectId.');
  }

  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return reject(res, 'date must be a valid date in YYYY-MM-DD format.');
  }

  const appointmentDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(appointmentDate.getTime()) || appointmentDate.toISOString().slice(0, 10) !== date) {
    return reject(res, 'date must be a valid calendar date.');
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (appointmentDate < today) {
    return reject(res, 'date cannot be in the past.');
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    return reject(res, `timeSlot must be one of: ${TIME_SLOTS.join(', ')}.`);
  }

  if (!['in-person', 'video'].includes(visitType)) {
    return reject(res, 'visitType must be either in-person or video.');
  }

  return next();
}

module.exports = validateAppointment;
