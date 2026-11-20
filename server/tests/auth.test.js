require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.mongodb_bin');
const app = require('../src/app');
const http = require('http');
const { User, Listing } = require('../src/models');
const runSeed = require('../src/seeds/seed');

let mongod;
let server;
let baseUrl;

const makeRequest = async (path, options = {}) => {
  const url = `${baseUrl}${path}`;
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
};

const runAuthTestSuite = async () => {
  console.log('====================================================');
  console.log('       RENTEASY AUTHENTICATION VERIFICATION         ');
  console.log('====================================================');

  // 1. Boot In-Memory MongoDB & Seed Data
  console.log('\n[1/7] Booting in-memory DB and loading seeds...');
  const seedResult = await runSeed({ keepConnectionAlive: true });
  mongod = seedResult.mongod;

  // 2. Start Test Express HTTP Server
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
  console.log(`✅ Test server running on ${baseUrl}`);

  try {
    // 3. Test Student Login (Rahul)
    console.log('\n[2/7] Testing Student Login (student@renteasy.in)...');
    const studentRes = await makeRequest('/auth/login', {
      method: 'POST',
      body: { email: 'student@renteasy.in', password: 'Password@123' },
    });
    if (studentRes.status !== 200 || !studentRes.data.data.token) {
      throw new Error(`Student login failed with status ${studentRes.status}`);
    }
    const studentToken = studentRes.data.data.token;
    console.log(`   + SUCCESS: Logged in as ${studentRes.data.data.user.name} (Role: ${studentRes.data.data.user.role})`);

    // 4. Test Provider Login (Suresh)
    console.log('\n[3/7] Testing Provider Login (provider@renteasy.in)...');
    const providerRes = await makeRequest('/auth/login', {
      method: 'POST',
      body: { email: 'provider@renteasy.in', password: 'Password@123' },
    });
    if (providerRes.status !== 200 || providerRes.data.data.user.role !== 'provider') {
      throw new Error(`Provider login failed with status ${providerRes.status}`);
    }
    const providerToken = providerRes.data.data.token;
    console.log(`   + SUCCESS: Logged in as ${providerRes.data.data.user.name} (Role: ${providerRes.data.data.user.role})`);

    // 5. Test Admin Login (Pooja)
    console.log('\n[4/7] Testing Admin Login (admin@renteasy.in)...');
    const adminRes = await makeRequest('/auth/login', {
      method: 'POST',
      body: { email: 'admin@renteasy.in', password: 'AdminPassword@123' },
    });
    if (adminRes.status !== 200 || adminRes.data.data.user.role !== 'admin') {
      throw new Error(`Admin login failed with status ${adminRes.status}`);
    }
    console.log(`   + SUCCESS: Logged in as ${adminRes.data.data.user.name} (Role: ${adminRes.data.data.user.role})`);

    // 6. Test Invalid Password Rejection
    console.log('\n[5/7] Testing Invalid Password Rejection (401)...');
    const invalidRes = await makeRequest('/auth/login', {
      method: 'POST',
      body: { email: 'student@renteasy.in', password: 'WrongPassword' },
    });
    if (invalidRes.status !== 401) {
      throw new Error(`Expected 401 Unauthorized, received ${invalidRes.status}`);
    }
    console.log(`   + SUCCESS: Rejected invalid password with 401: "${invalidRes.data.error.message}"`);

    // 7. Test Protected Route: GET /auth/me
    console.log('\n[6/7] Testing Protected Route (GET /auth/me)...');
    const meRes = await makeRequest('/auth/me', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    if (meRes.status !== 200 || meRes.data.data.user.email !== 'student@renteasy.in') {
      throw new Error(`GET /auth/me failed with status ${meRes.status}`);
    }
    console.log(`   + SUCCESS: Verified JWT token for user ${meRes.data.data.user.name} (${meRes.data.data.user.college})`);

    // 8. Test Forgot Password
    console.log('\n[7/8] Testing Forgot Password Dispatch...');
    const forgotRes = await makeRequest('/auth/forgot-password', {
      method: 'POST',
      body: { email: 'student@renteasy.in' },
    });
    if (forgotRes.status !== 200) {
      throw new Error(`Forgot password failed with status ${forgotRes.status}`);
    }
    console.log(`   + SUCCESS: Forgot password dispatched reset token.`);

    // 9. Test New User Registration
    console.log('\n[8/8] Testing New Student Registration...');
    const registerRes = await makeRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Neha Shinde',
        email: 'neha.shinde@mitaoe.ac.in',
        password: 'Password@123',
        role: 'student',
        phone: '+91 98230 77889',
        college: 'MIT Academy of Engineering (MITAOE), Alandi',
      },
    });
    if (registerRes.status !== 201 || !registerRes.data.data?.token) {
      console.error('Registration error details:', JSON.stringify(registerRes.data));
      throw new Error(`Registration failed with status ${registerRes.status}`);
    }
    console.log(`   + SUCCESS: Registered new student ${registerRes.data.data.user.name} (Referral: ${registerRes.data.data.user.referralCode})`);

    console.log('\n====================================================');
    console.log('       ALL AUTHENTICATION TESTS PASSED! (8/8)       ');
    console.log('====================================================');
    return true;
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongod) {
      await mongod.stop();
    }
  }
};

runAuthTestSuite()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Auth test suite failed:', err);
    process.exit(1);
  });
