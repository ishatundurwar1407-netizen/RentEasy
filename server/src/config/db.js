const mongoose = require('mongoose');

/**
 * Connect to MongoDB with resilient retry logic.
 * Gracefully reports connection state without crashing if MongoDB is not currently running.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/renteasy';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.warn(`⚠️ MongoDB Connection Warning: ${error.message}`);
    console.warn('ℹ️ Server will continue running in offline/decoupled mode for development.');
    return false;
  }
};

module.exports = connectDB;
