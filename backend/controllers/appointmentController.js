const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const appointmentEvents = require('../events/appointmentEvents');
const createHttpError = require('../utils/createHttpError');
const generateAppointmentNo = require('../utils/generateAppointmentNo');

const NEXT_VISIT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};
const VISIT_STATUS_TARGETS = Object.values(NEXT_VISIT_STATUS);

function getAppointmentResponse(appointment) {
  const record = appointment.toObject();
  const populatedDoctor = record.doctorId && typeof record.doctorId === 'object' && record.doctorId.name
    ? record.doctorId
    : null;
  const populatedPatient = record.patientId && typeof record.patientId === 'object' && record.patientId.name
    ? record.patientId
    : null;

  return {
    ...record,
    doctor: populatedDoctor
      ? {
        _id: String(populatedDoctor._id),
        name: populatedDoctor.name,
        specialization: populatedDoctor.specialization,
      }
      : null,
    ...(populatedPatient
      ? {
        patient: {
          _id: String(populatedPatient._id),
          name: populatedPatient.name,
          email: populatedPatient.email,
          phone: populatedPatient.phone,
        },
      }
      : {}),
  };
}

function validateAppointmentId(id) {
  if (!mongoose.isValidObjectId(id)) {
    throw createHttpError(400, 'id must be a valid MongoDB ObjectId.');
  }
}

async function createAppointment(req, res) {
  const { doctorId, date, timeSlot, visitType } = req.body;
  const appointmentDate = new Date(`${date}T00:00:00.000Z`);
  const doctor = await Doctor.findById(doctorId);

  if (!doctor) {
    throw createHttpError(400, 'Doctor not found.');
  }
  if (!doctor.isAvailable) {
    throw createHttpError(400, 'This doctor is not currently accepting appointments.');
  }

  const existingAppointment = await Appointment.findOne({
    doctorId,
    date: appointmentDate,
    timeSlot,
    status: { $ne: 'cancelled' },
  });
  if (existingAppointment) {
    throw createHttpError(409, 'That time slot is already booked.');
  }

  const fee = visitType === 'video'
    ? Math.round(doctor.consultationFee * 0.8)
    : doctor.consultationFee;
  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId,
    date: appointmentDate,
    timeSlot,
    visitType,
    fee,
  });
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  });
  await appointment.populate('doctorId', 'name specialization');

  const appointmentData = getAppointmentResponse(appointment);
  return res.status(201).json({
    success: true,
    message: 'Appointment booked successfully.',
    data: { appointment: appointmentData },
  });
}

async function getMyAppointments(req, res) {
  const records = await Appointment.find({ patientId: req.user.id })
    .populate('doctorId', 'name specialization')
    .sort({ date: -1, timeSlot: 1 });
  const appointments = records.map(getAppointmentResponse);

  return res.status(200).json({
    success: true,
    message: 'Appointments fetched successfully.',
    data: { appointments },
    appointments,
  });
}

async function getDoctorAppointments(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found.');
  }

  const records = await Appointment.find({ doctorId: doctor._id })
    .populate('patientId', 'name email phone')
    .populate('doctorId', 'name specialization')
    .sort({ date: 1, timeSlot: 1 });
  const appointments = records.map(getAppointmentResponse);

  return res.status(200).json({
    success: true,
    message: 'Doctor appointments fetched successfully.',
    data: { appointments },
    appointments,
  });
}

async function getBookedSlots(req, res) {
  const { doctorId, date } = req.query || {};
  if (typeof doctorId !== 'string' || !mongoose.isValidObjectId(doctorId)) {
    throw createHttpError(400, 'doctorId must be a valid MongoDB ObjectId.');
  }
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw createHttpError(400, 'date must be a valid date in YYYY-MM-DD format.');
  }

  const appointmentDate = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(appointmentDate.getTime()) || appointmentDate.toISOString().slice(0, 10) !== date) {
    throw createHttpError(400, 'date must be a valid calendar date.');
  }

  const existing = await Appointment.find({
    doctorId,
    date: appointmentDate,
    status: { $ne: 'cancelled' },
  })
    .select('timeSlot -_id')
    .lean();

  const bookedSlots = existing.map((item) => item.timeSlot);

  return res.status(200).json({
    success: true,
    message: 'Slot availability fetched successfully.',
    data: { bookedSlots },
  });
}

async function cancelAppointment(req, res) {
  validateAppointmentId(req.params.id);
  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    throw createHttpError(404, 'Appointment not found.');
  }
  if (String(appointment.patientId) !== req.user.id) {
    throw createHttpError(403, 'You can only cancel your own appointments.');
  }
  if (appointment.status !== 'booked') {
    throw createHttpError(400, 'Only booked appointments can be cancelled.');
  }

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  return res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully.',
    data: { appointment: getAppointmentResponse(appointment) },
  });
}

async function updateAppointmentStatus(req, res) {
  validateAppointmentId(req.params.id);
  const { status } = req.body || {};
  if (!VISIT_STATUS_TARGETS.includes(status)) {
    throw createHttpError(400, 'status must advance the appointment through the visit workflow.');
  }

  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) {
    throw createHttpError(404, 'Doctor profile not found.');
  }

  const appointment = await Appointment.findById(req.params.id)
    .populate('doctorId', 'userId name specialization');
  if (!appointment) {
    throw createHttpError(404, 'Appointment not found.');
  }
  if (!appointment.doctorId || String(appointment.doctorId._id) !== String(doctor._id)) {
    throw createHttpError(403, 'You can only update appointments assigned to you.');
  }
  if (NEXT_VISIT_STATUS[appointment.status] !== status) {
    throw createHttpError(400, `Appointment status must move from ${appointment.status} to ${NEXT_VISIT_STATUS[appointment.status] || 'no further status'}.`);
  }

  appointment.status = status;
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');
  await appointment.populate('patientId', 'name email phone');

  return res.status(200).json({
    success: true,
    message: 'Appointment status updated.',
    data: { appointment: getAppointmentResponse(appointment) },
  });
}

module.exports = {
  cancelAppointment,
  createAppointment,
  getBookedSlots,
  getDoctorAppointments,
  getMyAppointments,
  updateAppointmentStatus,
};
