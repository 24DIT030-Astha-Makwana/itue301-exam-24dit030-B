const assert = require('node:assert/strict');
const test = require('node:test');
const appointmentEvents = require('../events/appointmentEvents');
const registerReminderListener = require('../listeners/reminderListener');
const responseCache = require('../config/cache');

test('doctor cache uses a 60-second default TTL', () => {
  assert.equal(responseCache.options.stdTTL, 60);
});

test('appointment event emitter is shared and the reminder listener registers once', () => {
  assert.equal(appointmentEvents.listenerCount('appointment-booked'), 0);

  registerReminderListener();
  registerReminderListener();

  assert.equal(appointmentEvents.listenerCount('appointment-booked'), 1);
});
