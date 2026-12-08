const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

function runMiddleware(middleware, req) {
  const result = { nextCalled: false, statusCode: null, body: null };
  const res = {
    status(statusCode) {
      result.statusCode = statusCode;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };

  middleware(req, res, (error) => {
    if (error) result.error = error;
    else result.nextCalled = true;
  });

  return result;
}

test('authGuard rejects missing and invalid Bearer tokens', () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret';

  try {
    const missing = runMiddleware(authGuard, { get: () => undefined });
    const invalid = runMiddleware(authGuard, { get: () => 'Bearer invalid-token' });

    assert.equal(missing.statusCode, 401);
    assert.equal(invalid.statusCode, 401);
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('authGuard attaches token identity and authorize supports multiple roles', () => {
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-secret';

  try {
    const id = new mongoose.Types.ObjectId().toString();
    const token = jwt.sign({ id, role: 'doctor' }, process.env.JWT_SECRET, { expiresIn: '1h' });
    const request = { get: () => `Bearer ${token}` };
    const authentication = runMiddleware(authGuard, request);
    const authorization = runMiddleware(authorize('patient', 'doctor'), { user: request.user });

    assert.equal(authentication.nextCalled, true);
    assert.deepEqual(request.user, { id, role: 'doctor' });
    assert.equal(authorization.nextCalled, true);
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});

test('validateAppointment rejects invalid fields and accepts a future appointment', () => {
  const futureDate = new Date(Date.now() + (48 * 60 * 60 * 1000)).toISOString().slice(0, 10);
  const validBody = {
    doctorId: new mongoose.Types.ObjectId().toString(),
    date: futureDate,
    timeSlot: '09:30',
    visitType: 'video',
  };
  const valid = runMiddleware(validateAppointment, { body: validBody });
  const invalidDoctorId = runMiddleware(validateAppointment, { body: { ...validBody, doctorId: 'doctor-1' } });
  const invalidSlot = runMiddleware(validateAppointment, { body: { ...validBody, timeSlot: '08:00' } });

  assert.equal(valid.nextCalled, true);
  assert.equal(invalidDoctorId.statusCode, 400);
  assert.equal(invalidSlot.statusCode, 400);
});
