require('dotenv').config();

const cors = require('cors');
const express = require('express');
const connectDatabase = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const requestLogger = require('./middleware/requestLogger');
const registerReminderListener = require('./listeners/reminderListener');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

const allowedOrigins = new Set(
  [
    ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((origin) => origin.trim()) : []),
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ].filter(Boolean),
);

app.use(requestLogger);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  }),
);
app.use(express.json({ limit: '20kb' }));

function healthCheck(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'MediSlot API is running.',
    data: { name: 'MediSlot API' },
  });
}

app.get('/api/v1/health', healthCheck);
app.get('/api/health', healthCheck);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }

  await connectDatabase();
  registerReminderListener();

  const port = Number(process.env.PORT) || 5000;
  return app.listen(port, () => {
    console.log(`MediSlot API listening on port ${port}.`);
  });
}

if (require.main === module) {
  startServer().catch(async (error) => {
    console.error('Unable to start MediSlot API:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
