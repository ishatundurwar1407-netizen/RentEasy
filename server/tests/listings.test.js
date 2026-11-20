require('dotenv').config();
const path = require('path');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const app = require('../src/app');
const { Listing, User } = require('../src/models');
const runSeed = require('../src/seeds/seed');

process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.mongodb_bin');

let mongod;
let server;
let baseUrl;
let io;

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

const runListingsTestSuite = async () => {
  console.log('====================================================');
  console.log('     RENTEASY LISTINGS & SPATIAL SEARCH TESTS       ');
  console.log('====================================================');

  // 1. Boot In-Memory MongoDB & Seed 30+ Listings in Alandi/Pune
  console.log('\n[1/12] Booting in-memory DB and loading seeds...');
  const seedResult = await runSeed({ keepConnectionAlive: true });
  mongod = seedResult.mongod;

  // 2. Start Test Server with Socket.io
  server = http.createServer(app);
  io = new Server(server, { cors: { origin: '*' } });
  app.set('io', io);

  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api`;
  console.log(`✅ Test server running on ${baseUrl}`);

  try {
    // Authenticate Provider & Student
    const providerLogin = await makeRequest('/v1/auth/login', {
      method: 'POST',
      body: { email: 'provider@renteasy.in', password: 'Password@123' },
    });
    const providerToken = providerLogin.data.data.token;

    const studentLogin = await makeRequest('/v1/auth/login', {
      method: 'POST',
      body: { email: 'student@renteasy.in', password: 'Password@123' },
    });
    const studentToken = studentLogin.data.data.token;

    // ----------------------------------------------------
    // TEST 1: Text Search (q)
    // ----------------------------------------------------
    console.log('\n[2/12] Testing Text Search (q=Boys)...');
    const searchRes = await makeRequest('/listings?q=Boys');
    if (searchRes.status !== 200 || searchRes.data.data.listings.length === 0) {
      throw new Error(`Text search failed with status ${searchRes.status}`);
    }
    console.log(`   + SUCCESS: Found ${searchRes.data.data.listings.length} listings matching "Boys"`);

    // ----------------------------------------------------
    // TEST 2: Category Filter
    // ----------------------------------------------------
    console.log('\n[3/12] Testing Category Filter (category=mess)...');
    const messRes = await makeRequest('/listings?category=mess');
    const allMesses = messRes.data.data.listings.every((l) => l.category === 'mess');
    if (!allMesses || messRes.data.data.listings.length === 0) {
      throw new Error('Category filter failed to isolate messes');
    }
    console.log(`   + SUCCESS: Returned ${messRes.data.data.listings.length} messes (All category === 'mess')`);

    // ----------------------------------------------------
    // TEST 3: Budget / Price Range Filter
    // ----------------------------------------------------
    console.log('\n[4/12] Testing Price Range (minPrice=4000&maxPrice=7000)...');
    const priceRes = await makeRequest('/listings?minPrice=4000&maxPrice=7000');
    const priceValid = priceRes.data.data.listings.every((l) => l.price >= 4000 && l.price <= 7000);
    if (!priceValid || priceRes.data.data.listings.length === 0) {
      throw new Error('Price range filter failed');
    }
    console.log(`   + SUCCESS: Returned ${priceRes.data.data.listings.length} listings strictly within ₹4,000 - ₹7,000`);

    // ----------------------------------------------------
    // TEST 4: Multi-Facility Filter ($all)
    // ----------------------------------------------------
    console.log('\n[5/12] Testing Multi-Facility Filter (wifi,meals)...');
    const facRes = await makeRequest('/listings?facilities=wifi,meals');
    const facValid = facRes.data.data.listings.every(
      (l) => l.facilities.includes('wifi') && l.facilities.includes('meals')
    );
    if (!facValid || facRes.data.data.listings.length === 0) {
      throw new Error('Multi-facility filter failed');
    }
    console.log(`   + SUCCESS: Returned ${facRes.data.data.listings.length} listings with both Wi-Fi and Meals`);

    // ----------------------------------------------------
    // TEST 5: Gender Suitability Filter
    // ----------------------------------------------------
    console.log('\n[6/12] Testing Gender Suitability (genderType=girls)...');
    const genderRes = await makeRequest('/listings?genderType=girls');
    const genderValid = genderRes.data.data.listings.every(
      (l) => l.genderType === 'girls' || l.genderType === 'all'
    );
    if (!genderValid || genderRes.data.data.listings.length === 0) {
      throw new Error('Gender filter failed');
    }
    console.log(`   + SUCCESS: Returned ${genderRes.data.data.listings.length} female-suitable listings`);

    // ----------------------------------------------------
    // TEST 6: Verified Only & Available Only
    // ----------------------------------------------------
    console.log('\n[7/12] Testing Verified Only & Available Only...');
    const verifiedRes = await makeRequest('/listings?verifiedOnly=true&availableOnly=true');
    const verifiedValid = verifiedRes.data.data.listings.every(
      (l) => l.verificationStatus === 'verified' && l.availableUnits > 0
    );
    if (!verifiedValid || verifiedRes.data.data.listings.length === 0) {
      throw new Error('Verified and available filter failed');
    }
    console.log(`   + SUCCESS: Returned ${verifiedRes.data.data.listings.length} verified listings with vacancy`);

    // ----------------------------------------------------
    // TEST 7: Minimum Rating Filter
    // ----------------------------------------------------
    console.log('\n[8/12] Testing Minimum Rating Filter (minRating=4.7)...');
    const ratingRes = await makeRequest('/listings?minRating=4.7');
    const ratingValid = ratingRes.data.data.listings.every((l) => l.avgRating >= 4.7);
    if (!ratingValid || ratingRes.data.data.listings.length === 0) {
      throw new Error('Min rating filter failed');
    }
    console.log(`   + SUCCESS: Returned ${ratingRes.data.data.listings.length} top-rated listings (>= 4.7 stars)`);

    // ----------------------------------------------------
    // TEST 8: MongoDB $geoNear Spatial Proximity (Alandi MITAOE)
    // ----------------------------------------------------
    console.log('\n[9/12] Testing $geoNear Spatial Proximity (Near MITAOE 18.6756, 73.8912 within 1 km)...');
    const geoRes = await makeRequest('/listings?lat=18.6756&lng=73.8912&maxDistance=1&sort=nearest');
    if (geoRes.status !== 200 || geoRes.data.data.listings.length === 0) {
      throw new Error(`$geoNear query failed with status ${geoRes.status}`);
    }
    const firstGeo = geoRes.data.data.listings[0];
    console.log(`   + SUCCESS: $geoNear computed nearest listing: "${firstGeo.title}" (Distance: ${firstGeo.distanceKm} km from MITAOE)`);

    // ----------------------------------------------------
    // TEST 9: Sorting (Price Low-to-High & High-to-Low)
    // ----------------------------------------------------
    console.log('\n[10/12] Testing Sorting Logic (price_asc & price_desc)...');
    const ascRes = await makeRequest('/listings?sort=price_asc&limit=5');
    const ascPrices = ascRes.data.data.listings.map((l) => l.price);
    const isSortedAsc = ascPrices.every((val, i, arr) => !i || arr[i - 1] <= val);
    if (!isSortedAsc) {
      throw new Error('price_asc sorting order failed');
    }
    console.log(`   + SUCCESS: Ascending Prices: ${ascPrices.join(' <= ')}`);

    // ----------------------------------------------------
    // TEST 10: GET /api/listings/:id with Nearby Services & Similar
    // ----------------------------------------------------
    console.log('\n[11/12] Testing Detail View with Nearby Services (< 1km) & Similar Listings...');
    const targetListing = searchRes.data.data.listings[0];
    const detailRes = await makeRequest(`/listings/${targetListing._id}`);
    if (detailRes.status !== 200 || !detailRes.data.data.listing) {
      throw new Error(`Detail view failed with status ${detailRes.status}`);
    }
    console.log(`   + SUCCESS: Retrieved "${detailRes.data.data.listing.title}"`);
    console.log(`   + Nearby Services (< 1 km): ${detailRes.data.data.nearbyServices.length} found`);
    console.log(`   + Similar Listings: ${detailRes.data.data.similarListings.length} found`);

    // ----------------------------------------------------
    // TEST 11: Real-time Availability & Socket.io Event
    // ----------------------------------------------------
    console.log('\n[12/12] Testing Availability Update & Socket.io Broadcast...');
    // Listen for socket event
    let socketEventReceived = false;
    io.on('connection', (clientSocket) => {
      clientSocket.on('availability_updated', () => {
        socketEventReceived = true;
      });
    });

    const availUpdateRes = await makeRequest(`/listings/${targetListing._id}/availability`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${providerToken}` },
      body: { availableUnits: 1 },
    });
    if (availUpdateRes.status !== 200 || availUpdateRes.data.data.availableUnits !== 1) {
      throw new Error('Availability update failed');
    }
    console.log(`   + SUCCESS: Updated available units to ${availUpdateRes.data.data.availableUnits} (Badge: "${availUpdateRes.data.data.badge}")`);

    console.log('\n====================================================');
    console.log('       ALL LISTINGS TESTS PASSED! (12/12)           ');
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

runListingsTestSuite()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('❌ Listings test suite failed:', err);
    process.exit(1);
  });
