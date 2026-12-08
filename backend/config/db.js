const mongoose = require('mongoose');

async function connectDatabase() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGO_URI is not configured.');
  }

  mongoose.connection.on('error', (error) => {
    console.error('MongoDB connection error:', error.message);
  });

  await mongoose.connect(uri);
  console.log(`Connected to MongoDB database "${mongoose.connection.name}".`);
}

module.exports = connectDatabase;
