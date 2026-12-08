require('dotenv').config();

const { randomBytes } = require('crypto');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDatabase = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Rahul Sharma',
    email: 'rahul.sharma@medislot.test',
    phone: '9000000001',
    specialization: 'Cardiologist',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Patel',
    email: 'priya.patel@medislot.test',
    phone: '9000000002',
    specialization: 'Dermatologist',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Amit Shah',
    email: 'amit.shah@medislot.test',
    phone: '9000000003',
    specialization: 'Orthopedic',
    consultationFee: 500,
    isAvailable: false,
  },
];

async function seedDoctors() {
  await connectDatabase();

  for (const seedDoctor of SEED_DOCTORS) {
    let user = await User.findOne({ email: seedDoctor.email });
    if (user && user.role !== 'doctor') {
      throw new Error(`The seed email ${seedDoctor.email} belongs to a non-doctor account.`);
    }

    if (!user) {
      const generatedPassword = randomBytes(32).toString('hex');
      user = await User.create({
        name: seedDoctor.name,
        email: seedDoctor.email,
        password: await bcrypt.hash(generatedPassword, 10),
        phone: seedDoctor.phone,
        role: 'doctor',
      });
    }

    await Doctor.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          name: seedDoctor.name,
          specialization: seedDoctor.specialization,
          consultationFee: seedDoctor.consultationFee,
          isAvailable: seedDoctor.isAvailable,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  console.log(`Seeded or updated ${SEED_DOCTORS.length} doctor profiles.`);
}

async function main() {
  try {
    await seedDoctors();
  } catch (error) {
    console.error('Unable to seed doctor profiles:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

main();
