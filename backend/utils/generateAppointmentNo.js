const { randomBytes } = require('crypto');

function generateAppointmentNo() {
  const randomSuffix = randomBytes(6).toString('hex').toUpperCase();
  return `MS-${Date.now()}-${randomSuffix}`;
}

module.exports = generateAppointmentNo;
