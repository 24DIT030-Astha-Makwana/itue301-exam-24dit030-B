const mongoose = require('mongoose');
const { APPOINTMENT_STATUSES, TIME_SLOTS } = require('../utils/appointmentRules');

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true, trim: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, required: true, enum: TIME_SLOTS },
    visitType: { type: String, enum: ['in-person', 'video'], default: 'in-person' },
    status: { type: String, required: true, enum: APPOINTMENT_STATUSES, default: 'booked' },
    fee: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.models.Appointment || mongoose.model('Appointment', appointmentSchema);
