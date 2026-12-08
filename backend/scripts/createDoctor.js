require('dotenv').config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDatabase = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

async function createDoctor() {
  const name = process.env.DOCTOR_NAME?.trim();
  const email = process.env.DOCTOR_EMAIL?.trim().toLowerCase();
  const password = process.env.DOCTOR_PASSWORD;
  const phone = process.env.DOCTOR_PHONE?.trim();
  const specialization = process.env.DOCTOR_SPECIALIZATION?.trim();
  const consultationFee = Number(process.env.DOCTOR_CONSULTATION_FEE);

  if (!name || !email || !password || !phone || !specialization) {
    throw new Error('Set DOCTOR_NAME, DOCTOR_EMAIL, DOCTOR_PASSWORD, DOCTOR_PHONE and DOCTOR_SPECIALIZATION.');
  }
  if (password.length < 8) {
    throw new Error('DOCTOR_PASSWORD must be at least 8 characters long.');
  }
  if (!Number.isFinite(consultationFee) || consultationFee < 100 || consultationFee > 5000) {
    throw new Error('DOCTOR_CONSULTATION_FEE must be between 100 and 5000.');
  }

  await connectDatabase();
  if (await User.exists({ email })) {
    throw new Error('A user with DOCTOR_EMAIL already exists.');
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 10),
    phone,
    role: 'doctor',
  });

  try {
    const doctor = await Doctor.create({
      userId: user._id,
      name,
      specialization,
      consultationFee,
      isAvailable: true,
    });
    console.log(`Created doctor ${email} with profile ID ${doctor._id}.`);
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }
}

createDoctor()
  .catch((error) => {
    console.error('Unable to create doctor account:', error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
