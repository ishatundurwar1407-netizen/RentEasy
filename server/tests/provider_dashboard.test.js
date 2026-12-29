require('dotenv').config();
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const app = require('../src/app');
const { User, Listing, Booking, Review } = require('../src/models');
const runSeed = require('../src/seeds/seed');

process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.mongodb_bin');
// Force placeholder Razorpay & Firebase keys in test process so mock/local fallbacks are verified
process.env.RAZORPAY_KEY_ID = 'rzp_test_placeholder_key_id';
process.env.RAZORPAY_KEY_SECRET = 'placeholder_razorpay_secret';
delete process.env.FIREBASE_STORAGE_BUCKET;

let mongod;
let server;
let baseUrl;
let io;
const uploadedFilesToClean = [];

// 1x1 valid PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const jsonRequest = async (urlPath, options = {}) => {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
};

const runProviderTests = async () => {
  console.log('====================================================');
  console.log('     RENTEASY PROVIDER DASHBOARD & PLANS TESTS      ');
  console.log('====================================================');

  const seedResult = await runSeed({ keepConnectionAlive: true });
  mongod = seedResult.mongod;

  const emittedEvents = [];
  server = http.createServer(app);
  io = new Server(server, { cors: { origin: '*' } });
  const origEmit = io.emit.bind(io);
  io.emit = (event, payload) => {
    emittedEvents.push({ event, payload });
    return origEmit(event, payload);
  };
  app.set('io', io);

  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
  const originUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Register a fresh provider (starts on Free plan with 0 listings)
    const freshProvRes = await jsonRequest('/auth/register', {
      method: 'POST',
      body: {
        name: 'Kiran Test Host',
        email: 'kiran.provider@test.in',
        password: 'Password@123',
        role: 'provider',
        phone: '+91 90000 11111',
      },
    });
    assert.strictEqual(freshProvRes.status, 201, 'Fresh provider registration failed');
    const provToken = freshProvRes.data.data.token;
    const provAuth = { Authorization: `Bearer ${provToken}` };

    const studentLogin = await jsonRequest('/auth/login', {
      method: 'POST',
      body: { email: 'student@renteasy.in', password: 'Password@123' },
    });
    const studentToken = studentLogin.data.data.token;
    const studentAuth = { Authorization: `Bearer ${studentToken}` };
    console.log('✅ [1/9] Provider registered and student authenticated.');

    // 2. RBAC checks
    const unauthRes = await jsonRequest('/provider/overview');
    assert.strictEqual(unauthRes.status, 401, 'Expected 401 for unauthenticated overview');
    const studentRes = await jsonRequest('/provider/overview', { headers: studentAuth });
    assert.strictEqual(studentRes.status, 403, 'Expected 403 for student accessing provider overview');
    const studentSubRes = await jsonRequest('/subscriptions/me', { headers: studentAuth });
    assert.strictEqual(studentSubRes.status, 403, 'Expected 403 for student accessing /subscriptions/me');
    console.log('✅ [2/9] RBAC blocks unauthenticated and student roles.');

    // 3. Subscription plans catalog (Free=1, Basic=5, Premium=-1)
    const plansRes = await jsonRequest('/subscriptions/plans');
    assert.strictEqual(plansRes.status, 200);
    const plans = plansRes.data.data.plans;
    assert.strictEqual(plans.length, 3, 'Expected 3 subscription plans');
    assert.strictEqual(plans.find((p) => p.tier === 'free').maxListings, 1);
    assert.strictEqual(plans.find((p) => p.tier === 'basic').maxListings, 5);
    assert.strictEqual(plans.find((p) => p.tier === 'premium').maxListings, -1);
    assert.strictEqual(plansRes.data.data.isMockPayment, true);
    console.log('✅ [3/9] Subscription plans catalog verified (Free=1, Basic=5, Premium=unlimited, MOCK=true).');

    // 4. Local /uploads image storage via multipart listing creation
    const fd1 = new FormData();
    fd1.append('title', 'Free Plan PG One');
    fd1.append('category', 'pg');
    fd1.append('genderType', 'boys');
    fd1.append('description', 'Clean spacious boys PG near MITAOE Alandi with fast Wi-Fi and meals.');
    fd1.append('address', 'MITAOE Gate 1 Road, Alandi');
    fd1.append('area', 'Alandi');
    fd1.append('city', 'Pune');
    fd1.append('coordinates', JSON.stringify([73.8915, 18.6758]));
    fd1.append('price', '5500');
    fd1.append('priceUnit', 'month');
    fd1.append('deposit', '5500');
    fd1.append('totalUnits', '10');
    fd1.append('availableUnits', '5');
    fd1.append('facilities', JSON.stringify(['wifi', 'meals']));
    fd1.append('rules', JSON.stringify(['no_smoking']));
    fd1.append('images', new Blob([TINY_PNG], { type: 'image/png' }), 'room1.png');

    const create1Res = await fetch(`${baseUrl}/listings`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${provToken}` },
      body: fd1,
    });
    const create1Data = await create1Res.json();
    assert.strictEqual(create1Res.status, 201, `Create listing 1 failed: ${JSON.stringify(create1Data)}`);
    const listing1 = create1Data.data.listing;
    assert.strictEqual(listing1.isFeatured, false, 'Free listing must not be featured');
    const imgUrl1 = listing1.images[0].url;
    assert.ok(imgUrl1.startsWith('/uploads/listings/'), `Expected local /uploads/listings/ URL, got ${imgUrl1}`);
    const diskPath1 = path.join(__dirname, '..', imgUrl1.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath1), 'Uploaded listing image should exist on disk');
    uploadedFilesToClean.push(diskPath1);

    // Ensure static /uploads serving works with cross-origin headers
    const staticCheck = await fetch(`${originUrl}${imgUrl1}`);
    assert.strictEqual(staticCheck.status, 200, 'Static /uploads file must be served');
    assert.strictEqual(staticCheck.headers.get('cross-origin-resource-policy'), 'cross-origin');
    console.log('✅ [4/9] Multipart listing creation & local /uploads static serving verified.');

    // 5. Free plan limit enforcement (2nd active listing rejected with 403)
    const basePayload = {
      title: 'Free Plan PG Two',
      category: 'pg',
      genderType: 'girls',
      description: 'Safe girls PG near MITAOE Alandi with CCTV and home-cooked meals.',
      address: 'Charholi Road, Alandi',
      area: 'Alandi',
      city: 'Pune',
      coordinates: [73.892, 18.676],
      price: 6000,
      priceUnit: 'month',
      totalUnits: 6,
      availableUnits: 4,
    };
    const blocked2Res = await jsonRequest('/listings', {
      method: 'POST',
      headers: provAuth,
      body: basePayload,
    });
    assert.strictEqual(blocked2Res.status, 403, 'Expected 403 when Free plan exceeds 1 active listing');

    // Pause listing 1 -> creating listing 2 succeeds
    const pauseRes = await jsonRequest(`/listings/${listing1._id}`, {
      method: 'PUT',
      headers: provAuth,
      body: { status: 'inactive' },
    });
    assert.strictEqual(pauseRes.status, 200);
    assert.strictEqual(pauseRes.data.data.listing.status, 'inactive');

    const create2Res = await jsonRequest('/listings', {
      method: 'POST',
      headers: provAuth,
      body: basePayload,
    });
    assert.strictEqual(create2Res.status, 201, 'Expected 201 when previous listing is paused');
    const listing2 = create2Res.data.data.listing;

    // Attempting to reactivate listing 1 while on Free should fail 403
    const reactivateBlocked = await jsonRequest(`/listings/${listing1._id}`, {
      method: 'PUT',
      headers: provAuth,
      body: { status: 'active' },
    });
    assert.strictEqual(reactivateBlocked.status, 403, 'Reactivating above Free plan limit should return 403');
    console.log('✅ [5/9] Free plan active listing limit enforced on create & reactivate.');

    // 6. Upgrade to Basic via MOCK payment -> limit 5, boost enabled, listing featured
    const orderRes = await jsonRequest('/subscriptions/create-order', {
      method: 'POST',
      headers: provAuth,
      body: { tier: 'basic' },
    });
    assert.strictEqual(orderRes.status, 200);
    assert.strictEqual(orderRes.data.data.isMock, true);

    const verifyRes = await jsonRequest('/subscriptions/verify-payment', {
      method: 'POST',
      headers: provAuth,
      body: {
        tier: 'basic',
        razorpayOrderId: orderRes.data.data.orderId,
        razorpayPaymentId: 'sub_pay_mock_test_1',
        isMock: true,
      },
    });
    assert.strictEqual(verifyRes.status, 200);
    assert.strictEqual(verifyRes.data.data.tier, 'basic');
    assert.strictEqual(verifyRes.data.data.maxListings, 5);

    // Reactivate listing 1 now succeeds on Basic (now 2 active of 5)
    const reactivateOk = await jsonRequest(`/listings/${listing1._id}`, {
      method: 'PUT',
      headers: provAuth,
      body: { status: 'active' },
    });
    assert.strictEqual(reactivateOk.status, 200);

    // Basic allows up to 5 active listings total -> create 3 more (3, 4, 5)
    for (let i = 3; i <= 5; i += 1) {
      const resI = await jsonRequest('/listings', {
        method: 'POST',
        headers: provAuth,
        body: {
          ...basePayload,
          title: `Basic Plan PG ${i}`,
        },
      });
      assert.strictEqual(resI.status, 201, `Basic should allow listing #${i}`);
    }

    // 6th active listing on Basic must be blocked with 403 mentioning Basic and 5
    const blocked6Res = await jsonRequest('/listings', {
      method: 'POST',
      headers: provAuth,
      body: {
        ...basePayload,
        title: 'Basic Plan PG 6 Blocked',
      },
    });
    assert.strictEqual(blocked6Res.status, 403, 'Expected 403 on 6th active listing for Basic');
    assert.ok(
      blocked6Res.data.error.message.includes('Basic') && blocked6Res.data.error.message.includes('5'),
      `Expected Basic/5 in error message, got: ${blocked6Res.data.error.message}`
    );

    // Verify featured ranking boost in public listings API
    const featuredCheck = await jsonRequest('/listings?sort=newest&limit=50');
    const allItems = featuredCheck.data.data.listings;
    const firstNonFeaturedIdx = allItems.findIndex((item) => !item.isFeatured);
    const lastFeaturedIdx = allItems.map((i) => i.isFeatured).lastIndexOf(true);
    assert.ok(
      lastFeaturedIdx === -1 || firstNonFeaturedIdx === -1 || lastFeaturedIdx < firstNonFeaturedIdx,
      'Featured listings must rank ahead of non-featured listings'
    );
    console.log('✅ [6/9] Basic plan MOCK upgrade, 5-listing limit (6th blocked), and featured ranking boost verified.');

    // 7. Upgrade to Premium -> unlimited (6th+ succeeds) & all active listings featured
    const premOrder = await jsonRequest('/subscriptions/create-order', {
      method: 'POST',
      headers: provAuth,
      body: { tier: 'premium' },
    });
    const premVerify = await jsonRequest('/subscriptions/verify-payment', {
      method: 'POST',
      headers: provAuth,
      body: {
        tier: 'premium',
        razorpayOrderId: premOrder.data.data.orderId,
        isMock: true,
      },
    });
    assert.strictEqual(premVerify.status, 200);
    assert.strictEqual(premVerify.data.data.isUnlimited, true);

    const listing6Ok = await jsonRequest('/listings', {
      method: 'POST',
      headers: provAuth,
      body: {
        ...basePayload,
        title: 'Premium Unlimited PG 6',
      },
    });
    assert.strictEqual(listing6Ok.status, 201, 'Premium should allow 6th+ active listing');

    const provListingsRes = await jsonRequest('/provider/listings', { headers: provAuth });
    assert.ok(
      provListingsRes.data.data.listings.every((l) => l.isFeatured === true),
      'Premium plan must feature all active listings'
    );

    // Verify expired Premium subscription is flagged as expired & falls back to Free limit
    const { Subscription } = require('../src/models');
    await Subscription.updateMany(
      { provider: freshProvRes.data.data.user._id || freshProvRes.data.data.user.id, status: 'active' },
      { $set: { endDate: new Date(Date.now() - 24 * 60 * 60 * 1000) } }
    );
    const expiredSummaryRes = await jsonRequest('/subscriptions/me', { headers: provAuth });
    assert.strictEqual(expiredSummaryRes.data.data.tier, 'free');
    assert.strictEqual(expiredSummaryRes.data.data.isExpired, true);
    assert.strictEqual(expiredSummaryRes.data.data.isFallback, true);
    assert.strictEqual(expiredSummaryRes.data.data.previousTier, 'premium');
    const expiredBlocked = await jsonRequest('/listings', {
      method: 'POST',
      headers: provAuth,
      body: { ...basePayload, title: 'After Expiry Should Fail' },
    });
    assert.strictEqual(expiredBlocked.status, 403);
    assert.ok(
      expiredBlocked.data.error.message.includes('expired'),
      `Expected expiry note in error message, got: ${expiredBlocked.data.error.message}`
    );

    // Restore Premium subscription for step 8/9
    await Subscription.updateMany(
      { provider: freshProvRes.data.data.user._id || freshProvRes.data.data.user.id, status: 'expired' },
      { $set: { status: 'active', endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } }
    );
    console.log('✅ [7/9] Premium unlimited, expired-sub detection & Free fallback verified.');

    // 8. Availability update emits Socket.io availability_updated event
    emittedEvents.length = 0;
    const availRes = await jsonRequest(`/listings/${listing1._id}/availability`, {
      method: 'PATCH',
      headers: provAuth,
      body: { availableUnits: 2, totalUnits: 10 },
    });
    assert.strictEqual(availRes.status, 200);
    assert.strictEqual(availRes.data.data.availableUnits, 2);
    assert.ok(
      emittedEvents.some(
        (e) => e.event === 'availability_updated' && e.payload.listingId === listing1._id && e.payload.availableUnits === 2
      ),
      'Expected availability_updated Socket.io event'
    );
    console.log('✅ [8/9] Availability update emits Socket.io availability_updated event.');

    // 9. Overview, Earnings, Reviews, and Verification doc upload (ID + Property Proof)
    const verFd = new FormData();
    verFd.append('businessName', 'Kiran Student Homes');
    verFd.append('gstNumber', '27ABCDE1234F1Z5');
    verFd.append('listingId', listing1._id);
    verFd.append('idDocument', new Blob([TINY_PNG], { type: 'image/png' }), 'aadhaar.png');
    verFd.append('propertyProof', new Blob([TINY_PNG], { type: 'image/png' }), 'electricity.png');

    const verRes = await fetch(`${baseUrl}/provider/verification`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${provToken}` },
      body: verFd,
    });
    const verData = await verRes.json();
    assert.strictEqual(verRes.status, 200, `Verification upload failed: ${JSON.stringify(verData)}`);
    assert.strictEqual(verData.data.verification.status, 'pending');
    assert.ok(verData.data.verification.idDocumentUrl.startsWith('/uploads/verification/'));
    assert.ok(verData.data.verification.propertyProofUrl.startsWith('/uploads/verification/'));

    uploadedFilesToClean.push(
      path.join(__dirname, '..', verData.data.verification.idDocumentUrl.replace(/^\//, '')),
      path.join(__dirname, '..', verData.data.verification.propertyProofUrl.replace(/^\//, ''))
    );

    const [overviewRes, earningsRes, reviewsRes] = await Promise.all([
      jsonRequest('/provider/overview', { headers: provAuth }),
      jsonRequest('/provider/earnings', { headers: provAuth }),
      jsonRequest('/provider/reviews', { headers: provAuth }),
    ]);
    assert.strictEqual(overviewRes.status, 200);
    assert.strictEqual(overviewRes.data.data.verificationStatus, 'pending');
    assert.strictEqual(earningsRes.status, 200);
    assert.strictEqual(earningsRes.data.data.monthlyEarnings.length, 6);
    assert.strictEqual(reviewsRes.status, 200);
    console.log('✅ [9/9] Overview, earnings (6-month series), reviews, and verification upload verified.');

    console.log('\n🎉 ALL 9/9 PROVIDER DASHBOARD & SUBSCRIPTION TESTS PASSED!\n');
  } finally {
    // Cleanup temp uploaded test files
    for (const filePath of uploadedFilesToClean) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    io?.close();
    server?.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  }
};

runProviderTests().catch((err) => {
  console.error('❌ Provider dashboard test failed:', err);
  process.exit(1);
});
