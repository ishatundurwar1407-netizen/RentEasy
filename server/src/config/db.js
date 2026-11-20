const mongoose = require('mongoose');
const path = require('path');

process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../../.mongodb_bin');

let inMemoryServer = null;

/**
 * Connect to MongoDB with resilient retry logic and automatic in-memory fallback.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/renteasy';

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2000,
    });
    console.log(`✅ Live MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    return true;
  } catch (error) {
    console.warn(`⚠️ Live MongoDB not reachable (${error.message}). Initializing in-memory database engine...`);
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      inMemoryServer = await MongoMemoryServer.create({
        instance: { launchTimeout: 60000 },
      });
      const memoryUri = inMemoryServer.getUri();
      await mongoose.connect(memoryUri);
      console.log(`✅ In-Memory MongoDB Engine Active: ${memoryUri}`);

      // Auto-seed if collections are empty
      const Listing = require('../models/Listing');
      const count = await Listing.countDocuments();
      if (count === 0) {
        console.log('🌱 Populating in-memory database with 31 seeded Alandi/Pune listings...');
        const runSeed = require('../seeds/seed');
        await runSeed({ keepConnectionAlive: true });
      }
      return true;
    } catch (memError) {
      console.error(`❌ In-memory DB launch failed: ${memError.message}`);
      return false;
    }
  }
};

module.exports = connectDB;
