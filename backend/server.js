require('dotenv').config();

const cors = require('cors');
const express = require('express');
const connectDatabase = require('./config/database');

const app = express();
const port = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  }),
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', name: 'MediSlot API' });
});

async function startServer() {
  await connectDatabase();
  app.listen(port, () => {
    console.log(`MediSlot API listening on port ${port}.`);
  });
}

startServer().catch((error) => {
  console.error('Unable to start MediSlot API:', error.message);
  process.exitCode = 1;
});
