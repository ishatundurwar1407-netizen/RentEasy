const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../../.mongodb_bin');
process.env.JWT_SECRET = 'test_only_jwt_secret_key_for_jest_suite_min_32_chars';
process.env.RAZORPAY_KEY_ID = 'rzp_test_placeholder_mock';
process.env.RAZORPAY_KEY_SECRET = 'placeholder_secret';

const app = require('../../src/app');
const { User, Listing, Booking, SubscriptionPlan } = require('../../src/models');
const { queryCache } = require('../../src/utils/cache');

let mongod;

/**
 * Starts an in-memory MongoDB instance and connects Mongoose.
 */
const setupTestDB = async () => {
  if (!mongod) {
    const binDir = path.resolve(__dirname, '../../.mongodb_bin');
    const cachedBin = path.join(binDir, 'mongod-x64-win32-8.2.6.exe');
    mongod = await MongoMemoryServer.create({
      binary: fs.existsSync(cachedBin)
        ? { systemBinary: cachedBin }
        : { downloadDir: binDir, version: '8.2.6' },
      instance: { launchTimeout: 30000 },
    });
  }
  const uri = mongod.getUri();
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
  queryCache.clear();
};

/**
 * Clears all collections and query cache between tests/suites.
 */
const clearTestDB = async () => {
  queryCache.clear();
  if (mongoose.connection.readyState !== 1) return;
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

/**
 * Disconnects Mongoose and stops MongoMemoryServer.
 */
const teardownTestDB = async () => {
  queryCache.clear();
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongod) {
    await mongod.stop();
    mongod = null;
  }
};

/**
 * Creates deterministic test users (student, provider, admin) and their JWT tokens.
 */
const seedTestUsers = async () => {
  const [student, otherStudent, provider, otherProvider, admin] = await Promise.all([
    User.create({
      name: 'Test Student',
      email: 'student@test.renteasy.in',
      passwordHash: 'Password@123',
      role: 'student',
      phone: '9876543210',
    }),
    User.create({
      name: 'Other Student',
      email: 'other.student@test.renteasy.in',
      passwordHash: 'Password@123',
      role: 'student',
      phone: '9876543211',
    }),
    User.create({
      name: 'Test Provider',
      email: 'provider@test.renteasy.in',
      passwordHash: 'Password@123',
      role: 'provider',
      phone: '9876543212',
      providerDetails: {
        businessName: 'Sai Krupa Stays',
        idDocumentUrl: '/uploads/verification/private-id.pdf',
        propertyProofUrl: '/uploads/verification/private-deed.pdf',
        verificationStatus: 'verified',
      },
    }),
    User.create({
      name: 'Other Provider',
      email: 'other.provider@test.renteasy.in',
      passwordHash: 'Password@123',
      role: 'provider',
      phone: '9876543213',
    }),
    User.create({
      name: 'Test Admin',
      email: 'admin@test.renteasy.in',
      passwordHash: 'AdminPass@123',
      role: 'admin',
      phone: '9876543214',
    }),
  ]);

  return {
    student,
    otherStudent,
    provider,
    otherProvider,
    admin,
    studentToken: student.generateAuthToken(),
    otherStudentToken: otherStudent.generateAuthToken(),
    providerToken: provider.generateAuthToken(),
    otherProviderToken: otherProvider.generateAuthToken(),
    adminToken: admin.generateAuthToken(),
  };
};

/**
 * Creates sample listings for search/filter/booking tests.
 */
const seedTestListings = async (providerId) => {
  const listings = await Listing.insertMany([
    {
      provider: providerId,
      title: 'Sai Krupa Boys PG',
      slug: 'sai-krupa-boys-pg-test1',
      category: 'pg',
      description: 'Clean and verified boys PG just 300m from MITAOE main gate with WiFi and meals.',
      price: 6000,
      priceUnit: 'month',
      deposit: 6000,
      address: 'Kelgaon Road, Alandi, Pune',
      area: 'Kelgaon Road',
      location: { type: 'Point', coordinates: [73.8915, 18.6758] },
      distanceFromCollege: 0.3,
      genderType: 'boys',
      facilities: ['wifi', 'meals', 'cctv'],
      totalUnits: 5,
      availableUnits: 3,
      verificationStatus: 'verified',
      isFeatured: true,
      avgRating: 4.8,
      reviewCount: 12,
      status: 'active',
    },
    {
      provider: providerId,
      title: 'Radha Girls Hostel',
      slug: 'radha-girls-hostel-test2',
      category: 'hostel',
      description: 'Safe girls hostel with warden, CCTV security, and home-style mess near Indrayani.',
      price: 5500,
      priceUnit: 'month',
      deposit: 5000,
      address: 'Indrayani Ghat, Alandi, Pune',
      area: 'Indrayani Ghat',
      location: { type: 'Point', coordinates: [73.8920, 18.6745] },
      distanceFromCollege: 0.6,
      genderType: 'girls',
      facilities: ['wifi', 'security'],
      totalUnits: 4,
      availableUnits: 2,
      verificationStatus: 'pending',
      isFeatured: false,
      avgRating: 4.2,
      reviewCount: 5,
      status: 'active',
    },
    {
      provider: providerId,
      title: 'Annapurna Student Mess',
      slug: 'annapurna-student-mess-test3',
      category: 'mess',
      description: 'Hygienic unlimited veg thali mess plan ideal for MITAOE engineering students.',
      price: 2800,
      priceUnit: 'month',
      deposit: 0,
      address: 'Dehu Phata, Alandi, Pune',
      area: 'Dehu Phata',
      location: { type: 'Point', coordinates: [73.8890, 18.6720] },
      distanceFromCollege: 1.1,
      genderType: 'all',
      facilities: ['meals'],
      totalUnits: 20,
      availableUnits: 10,
      verificationStatus: 'verified',
      isFeatured: false,
      avgRating: 4.5,
      reviewCount: 8,
      status: 'active',
    },
  ]);

  return listings;
};

module.exports = {
  app,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedTestUsers,
  seedTestListings,
  User,
  Listing,
  Booking,
  SubscriptionPlan,
};
