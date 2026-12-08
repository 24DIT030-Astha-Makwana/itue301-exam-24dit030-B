const mongoose = require('mongoose');
const { APPOINTMENT_STATUSES, TIME_SLOTS } = require('../utils/appointmentRules');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true, trim: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true, enum: TIME_SLOTS },
    visitType: { type: String, required: true, enum: ['in-person', 'video'] },
    status: { type: String, required: true, enum: APPOINTMENT_STATUSES, default: 'booked' },
    fee: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

appointmentSchema.index({ patientId: 1, date: -1, createdAt: -1 });
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1, status: 1 });

module.exports = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
