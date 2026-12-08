const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

test('User requires a 10-digit phone number and supports the defined roles', () => {
  const user = new User({
    name: 'Test Patient',
    email: 'patient@example.test',
    password: 'secure-password',
    phone: '1234567890',
    role: 'patient',
  });
  const invalidUser = new User({
    name: 'Invalid Patient',
    email: 'invalid@example.test',
    password: 'secure-password',
    phone: '123456789',
  });

  assert.equal(user.validateSync(), undefined);
  assert.ok(invalidUser.validateSync().errors.phone);
  assert.deepEqual(User.schema.path('role').enumValues, ['patient', 'doctor', 'admin']);
  assert.equal(User.schema.options.timestamps, true);
});

test('Doctor consultation fees are restricted to 100 through 5000', () => {
  const userId = new mongoose.Types.ObjectId();
  const validDoctor = new Doctor({
    userId,
    name: 'Dr Example',
    specialization: 'Cardiology',
    consultationFee: 100,
  });
  const lowFeeDoctor = new Doctor({
    userId,
    name: 'Dr Example',
    specialization: 'Cardiology',
    consultationFee: 99,
  });
  const highFeeDoctor = new Doctor({
    userId,
    name: 'Dr Example',
    specialization: 'Cardiology',
    consultationFee: 5001,
  });

  assert.equal(validDoctor.validateSync(), undefined);
  assert.ok(lowFeeDoctor.validateSync().errors.consultationFee);
  assert.ok(highFeeDoctor.validateSync().errors.consultationFee);
  assert.equal(validDoctor.isAvailable, true);
  assert.equal(Doctor.schema.options.timestamps, true);
});

test('Appointment defaults and required indexes match the booking contract', () => {
  const appointment = new Appointment({
    appointmentNo: 'MS-TEST-1',
    patientId: new mongoose.Types.ObjectId(),
    doctorId: new mongoose.Types.ObjectId(),
    date: new Date('2030-01-15T00:00:00.000Z'),
    timeSlot: '09:00',
    fee: 500,
  });
  const indexes = Appointment.schema.indexes().map(([keys]) => keys);
  const appointmentNoIndex = Appointment.schema.indexes().find(([keys]) => keys.appointmentNo === 1);

  assert.equal(appointment.visitType, 'in-person');
  assert.equal(appointment.status, 'booked');
  assert.equal(appointment.validateSync(), undefined);
  assert.ok(indexes.some((keys) => JSON.stringify(keys) === JSON.stringify({ doctorId: 1, date: 1, timeSlot: 1 })));
  assert.ok(indexes.some((keys) => JSON.stringify(keys) === JSON.stringify({ patientId: 1, date: -1 })));
  assert.equal(appointmentNoIndex[1].unique, true);
  assert.equal(Appointment.schema.options.timestamps, true);
});
