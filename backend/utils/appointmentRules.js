const TIME_SLOTS = Object.freeze([
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
]);

const APPOINTMENT_STATUSES = Object.freeze([
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
]);

module.exports = { APPOINTMENT_STATUSES, TIME_SLOTS };
