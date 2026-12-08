const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^\S+@\S+\.\S+$/,
    },
    password: { type: String, required: true, minlength: 8, select: false },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    role: { type: String, enum: ['patient', 'doctor'], default: 'patient', required: true },
  },
  { timestamps: true },
);

userSchema.set('toJSON', {
  transform(_document, returned) {
    delete returned.password;
    delete returned.__v;
    return returned;
  },
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
