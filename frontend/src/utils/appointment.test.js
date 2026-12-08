import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterAppointments,
  formatAppointmentDate,
  getInitials,
  getLocalDateInputValue,
  getPayableFee,
} from './appointment.js';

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

test('combines appointment status and visit type filters', () => {
  const appointments = [
    { appointmentNo: 'MS-1', status: 'booked', visitType: 'video' },
    { appointmentNo: 'MS-2', status: 'booked', visitType: 'in-person' },
    { appointmentNo: 'MS-3', status: 'completed', visitType: 'video' },
  ];

  assert.deepEqual(filterAppointments(appointments, 'booked', 'video'), [appointments[0]]);
  assert.deepEqual(filterAppointments(appointments, 'all', 'video'), [appointments[0], appointments[2]]);
  assert.deepEqual(filterAppointments(appointments, 'all', 'all'), appointments);
});

test('extracts doctor and patient initials and formats local date input strings', () => {
  assert.equal(getInitials('Dr. Rahul Sharma'), 'RS');
  assert.equal(getInitials('Aarav'), 'AA');
  assert.equal(getInitials('', 'DR'), 'DR');
  assert.equal(getLocalDateInputValue(new Date(2026, 11, 8)), '2026-12-08');
});
