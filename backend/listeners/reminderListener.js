const appointmentEvents = require('../events/appointmentEvents');

const REMINDER_DELAY_MS = 2000;
let listenerRegistered = false;

function registerReminderListener() {
  if (listenerRegistered) return;

  listenerRegistered = true;
  appointmentEvents.on('appointment-booked', async (appointment) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = appointment;
      const appointmentDate = new Date(date).toISOString().slice(0, 10);
      const details = `appointmentNo=${appointmentNo} doctor="${doctorName}" date=${appointmentDate} timeSlot=${timeSlot}`;

      console.log(`[${new Date().toISOString()}] [REMINDER] start ${details}`);
      await new Promise((resolve) => setTimeout(resolve, REMINDER_DELAY_MS));
      console.log(`[${new Date().toISOString()}] [REMINDER] done ${details}`);
    } catch (error) {
      console.error(
        `[${new Date().toISOString()}] [REMINDER] failed for ${appointment?.appointmentNo || 'unknown appointment'}:`,
        error,
      );
    }
  });
}

module.exports = registerReminderListener;
