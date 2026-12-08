const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    specialization: { type: String, required: true, trim: true, maxlength: 100 },
    consultationFee: { type: Number, required: true, min: 100, max: 5000 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
);

doctorSchema.index({ name: 1 });

module.exports = mongoose.models.Doctor || mongoose.model('Doctor', doctorSchema);
