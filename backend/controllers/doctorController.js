const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const createHttpError = require('../utils/createHttpError');

async function getDoctors(_req, res) {
  const doctors = await Doctor.find()
    .select('name specialization consultationFee isAvailable')
    .sort({ name: 1 })
    .lean();

  const doctorData = doctors.map((doctor) => ({
    _id: String(doctor._id),
    id: String(doctor._id),
    name: doctor.name,
    specialization: doctor.specialization,
    consultationFee: doctor.consultationFee,
    isAvailable: doctor.isAvailable,
  }));

  return res.status(200).json({
    success: true,
    message: 'Doctors fetched successfully.',
    data: doctorData,
  });
}

async function toggleAvailability(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'id must be a valid MongoDB ObjectId.');
  }

  const doctor = await Doctor.findById(id);
  if (!doctor) {
    throw createHttpError(404, 'Doctor not found.');
  }
  if (String(doctor.userId) !== req.user.id) {
    throw createHttpError(403, 'You can only update your own doctor profile.');
  }

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  return res.status(200).json({
    success: true,
    message: 'Doctor availability updated.',
    data: {
      doctor: {
        _id: String(doctor._id),
        id: String(doctor._id),
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
    },
  });
}

module.exports = { getDoctors, toggleAvailability };
