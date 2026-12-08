import assert from 'node:assert/strict';
import test from 'node:test';
import { formatAppointmentDate, getPayableFee } from './appointment.js';

test('formats appointment dates as DD/MM/YYYY without shifting the calendar day', () => {
  assert.equal(formatAppointmentDate('2026-12-08'), '08/12/2026');
  assert.equal(formatAppointmentDate('not-a-date'), '—');
});

test('calculates the in-person fee and rounded video discount from the selected doctor', () => {
  const doctor = { consultationFee: 999 };

  assert.equal(getPayableFee(doctor, 'in-person'), 999);
  assert.equal(getPayableFee(doctor, 'video'), 799);
  assert.equal(getPayableFee(undefined, 'video'), 0);
});
