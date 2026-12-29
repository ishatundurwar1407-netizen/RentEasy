require('dotenv').config();
const assert = require('assert');
const http = require('http');
const path = require('path');
const mongoose = require('mongoose');
const app = require('../src/app');
const { Listing, Booking, ContactMessage, AmbassadorApplication } = require('../src/models');
const runSeed = require('../src/seeds/seed');

process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.mongodb_bin');

let mongod;
let server;
let baseUrl;

const jsonRequest = async (urlPath, options = {}) => {
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  return { status: res.status, data };
};

const runTests = async () => {
  console.log('====================================================');
  console.log('   RENTEASY COMMUNITY, SUPPORT & SERVICES TESTS     ');
  console.log('====================================================');

  const seedResult = await runSeed({ keepConnectionAlive: true });
  mongod = seedResult.mongod;

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

  try {
    // 0. Login users
    const studentLogin = await jsonRequest('/auth/login', {
      method: 'POST',
      body: { email: 'student@renteasy.in', password: 'Password@123' },
    });
    const providerLogin = await jsonRequest('/auth/login', {
      method: 'POST',
      body: { email: 'provider@renteasy.in', password: 'Password@123' },
    });
    const adminLogin = await jsonRequest('/auth/login', {
      method: 'POST',
      body: { email: 'admin@renteasy.in', password: 'AdminPassword@123' },
    });

    assert.strictEqual(studentLogin.status, 200);
    assert.strictEqual(providerLogin.status, 200);
    assert.strictEqual(adminLogin.status, 200);

    const studentAuth = { Authorization: `Bearer ${studentLogin.data.data.token}` };
    const providerAuth = { Authorization: `Bearer ${providerLogin.data.data.token}` };
    const adminAuth = { Authorization: `Bearer ${adminLogin.data.data.token}` };

    // 1. Services multi-category filter
    const allowedServiceCats = new Set(['mess', 'laundry', 'transport', 'healthcare', 'other']);
    const servicesRes = await jsonRequest('/listings?types=mess,laundry,transport,healthcare,other&limit=50');
    assert.strictEqual(servicesRes.status, 200, 'Services query failed');
    assert.ok(servicesRes.data.data.listings.length > 0, 'Expected non-housing service listings');
    servicesRes.data.data.listings.forEach((item) => {
      assert.ok(
        allowedServiceCats.has(item.category),
        `Unexpected housing category ${item.category} in services response`
      );
    });
    console.log(`✅ Test 1 PASSED: Services multi-category filter (${servicesRes.data.data.listings.length} services)`);

    // 2. Community auth guard
    const unauthPost = await jsonRequest('/community', {
      method: 'POST',
      body: { title: 'Test post title', content: 'Trying to post without logging in here.' },
    });
    assert.strictEqual(unauthPost.status, 401, 'Posting without auth must return 401');
    console.log('✅ Test 2 PASSED: Community posting requires login (401)');

    // 3. Community CRUD: create with recommendedListing, filter, like, comment, report
    const messListing = await Listing.findOne({ category: 'mess', status: 'active' });
    assert.ok(messListing, 'Expected seeded mess listing');

    const createPostRes = await jsonRequest('/community', {
      method: 'POST',
      headers: studentAuth,
      body: {
        title: 'Best veg tiffin near MITAOE Gate 2',
        content: 'Clean thalis, on-time dinner delivery, and great monthly pricing for first years.',
        category: 'recommendations',
        area: 'Kelgaon Road',
        college: 'MITAOE, Alandi',
        tags: 'mess,veg,gate-2',
        recommendedListing: messListing._id.toString(),
      },
    });
    assert.strictEqual(createPostRes.status, 201, 'Create community post failed');
    const post = createPostRes.data.data.post;
    assert.strictEqual(post.recommendedListing._id.toString(), messListing._id.toString());
    assert.ok(post.tags.includes('recommend-a-provider'), 'Expected recommend-a-provider tag');

    const filterRes = await jsonRequest(
      '/community?category=recommendations&area=Kelgaon%20Road&recommendedOnly=true'
    );
    assert.strictEqual(filterRes.status, 200);
    assert.ok(filterRes.data.data.posts.some((p) => p._id === post._id));

    const likeRes = await jsonRequest(`/community/${post._id}/like`, {
      method: 'POST',
      headers: studentAuth,
    });
    assert.strictEqual(likeRes.status, 200);
    assert.strictEqual(likeRes.data.data.isLiked, true);
    assert.strictEqual(likeRes.data.data.likeCount, 1);

    const commentRes = await jsonRequest(`/community/${post._id}/comments`, {
      method: 'POST',
      headers: providerAuth,
      body: { text: 'Thanks for sharing this recommendation with MITAOE juniors!' },
    });
    assert.strictEqual(commentRes.status, 201);
    assert.strictEqual(commentRes.data.data.commentCount, 1);

    const reportRes = await jsonRequest(`/community/${post._id}/report`, {
      method: 'POST',
      headers: providerAuth,
      body: { reason: 'Checking report workflow test case' },
    });
    assert.strictEqual(reportRes.status, 200);
    assert.strictEqual(reportRes.data.data.reportedCount, 1);

    const dupReportRes = await jsonRequest(`/community/${post._id}/report`, {
      method: 'POST',
      headers: providerAuth,
      body: { reason: 'Duplicate report test' },
    });
    assert.strictEqual(dupReportRes.status, 409, 'Duplicate report must return 409');
    console.log('✅ Test 3 PASSED: Community create, recommend link, filter, like, comment & report');

    // 4. Help Center FAQs & Support Tickets across student, provider, and admin
    const faqRes = await jsonRequest('/support/faqs?q=token');
    assert.strictEqual(faqRes.status, 200);
    assert.ok(faqRes.data.data.faqs.length > 0, 'Expected token FAQ results');

    const studentTicket = await jsonRequest('/support/tickets', {
      method: 'POST',
      headers: studentAuth,
      body: {
        subject: 'Refund inquiry for token deposit',
        message: 'Could you please confirm when my token advance refund will reflect?',
        category: 'deposit_refund',
        priority: 'high',
      },
    });
    assert.strictEqual(studentTicket.status, 201);

    const providerTicket = await jsonRequest('/support/tickets', {
      method: 'POST',
      headers: providerAuth,
      body: {
        subject: 'Verification document review question',
        message: 'I uploaded my property deed yesterday and want to check review ETA.',
        category: 'verification',
        priority: 'medium',
      },
    });
    assert.strictEqual(providerTicket.status, 201);

    const myStudentTickets = await jsonRequest('/support/tickets/my', { headers: studentAuth });
    assert.strictEqual(myStudentTickets.status, 200);
    assert.strictEqual(myStudentTickets.data.data.tickets.length, 1);

    const myProviderTickets = await jsonRequest('/support/tickets/my', { headers: providerAuth });
    assert.strictEqual(myProviderTickets.status, 200);
    assert.strictEqual(myProviderTickets.data.data.tickets.length, 1);

    const adminTickets = await jsonRequest('/admin/support', { headers: adminAuth });
    assert.strictEqual(adminTickets.status, 200);
    assert.ok(adminTickets.data.data.tickets.length >= 2);
    console.log('✅ Test 4 PASSED: Searchable FAQs & Support tickets synced with Student, Provider, and Admin');

    // 5. Post-booking CSAT & general feedback
    const completedBooking = await Booking.findOne({ status: 'completed' });
    assert.ok(completedBooking, 'Expected seeded completed booking');

    const eligibleBefore = await jsonRequest('/support/csat/eligible', { headers: studentAuth });
    assert.strictEqual(eligibleBefore.status, 200);
    assert.ok(
      eligibleBefore.data.data.pendingBookings.some(
        (b) => b._id.toString() === completedBooking._id.toString()
      )
    );

    const csatRes = await jsonRequest('/support/feedback', {
      method: 'POST',
      headers: studentAuth,
      body: {
        bookingId: completedBooking._id.toString(),
        feedbackType: 'csat',
        score: 5,
        photosMatchedReality: true,
        comments: 'Everything matched the photos and owner was super welcoming.',
      },
    });
    assert.strictEqual(csatRes.status, 201);

    const dupCsatRes = await jsonRequest('/support/feedback', {
      method: 'POST',
      headers: studentAuth,
      body: {
        bookingId: completedBooking._id.toString(),
        feedbackType: 'csat',
        score: 4,
      },
    });
    assert.strictEqual(dupCsatRes.status, 409, 'Duplicate CSAT for same booking must return 409');

    const eligibleAfter = await jsonRequest('/support/csat/eligible', { headers: studentAuth });
    assert.strictEqual(
      eligibleAfter.data.data.pendingBookings.some(
        (b) => b._id.toString() === completedBooking._id.toString()
      ),
      false
    );

    const generalFb = await jsonRequest('/support/feedback', {
      method: 'POST',
      headers: studentAuth,
      body: {
        feedbackType: 'general',
        score: 5,
        category: 'booking_experience',
        comments: 'Super easy to compare PGs near MITAOE!',
      },
    });
    assert.strictEqual(generalFb.status, 201);
    console.log('✅ Test 5 PASSED: Post-booking CSAT rating prompt & general feedback');

    // 6. Contact message endpoint
    const contactRes = await jsonRequest('/support/contact', {
      method: 'POST',
      body: {
        name: 'Aditi Kulkarni',
        email: 'aditi@mitaoe.ac.in',
        phone: '+91 98765 43210',
        topic: 'housing',
        subject: 'Girls PG availability in July',
        message: 'Looking for verified girls PGs within 500m of MITAOE gate.',
      },
    });
    assert.strictEqual(contactRes.status, 201);
    const savedMsg = await ContactMessage.findById(contactRes.data.data.inquiryId);
    assert.ok(savedMsg, 'Contact inquiry should be saved in DB');
    console.log('✅ Test 6 PASSED: Contact form inquiry saved');

    // 7. Student Ambassador application
    const ambRes = await jsonRequest('/ambassador/apply', {
      method: 'POST',
      headers: studentAuth,
      body: {
        name: 'Rahul Deshmukh',
        email: 'student@renteasy.in',
        phone: '+91 98230 11223',
        college: 'MIT Academy of Engineering (MITAOE), Alandi',
        year: 'TE',
        branch: 'Computer Engineering',
        area: 'Alandi',
        socialHandle: '@rahul_mitaoe',
        motivation: 'I lead a student club and love helping freshers find safe housing.',
      },
    });
    assert.strictEqual(ambRes.status, 201);

    const dupAmbRes = await jsonRequest('/ambassador/apply', {
      method: 'POST',
      headers: studentAuth,
      body: {
        name: 'Rahul Deshmukh',
        email: 'student@renteasy.in',
        phone: '+91 98230 11223',
        college: 'MIT Academy of Engineering (MITAOE), Alandi',
        year: 'TE',
        branch: 'Computer Engineering',
        motivation: 'Submitting duplicate application to verify guard works properly.',
      },
    });
    assert.strictEqual(dupAmbRes.status, 409);

    const myAmb = await jsonRequest('/ambassador/me', { headers: studentAuth });
    assert.strictEqual(myAmb.status, 200);
    assert.strictEqual(myAmb.data.data.application.status, 'pending');
    const dbApp = await AmbassadorApplication.findOne({ email: 'student@renteasy.in' });
    assert.ok(dbApp);
    console.log('✅ Test 7 PASSED: Student Ambassador signup & duplicate guard');

    console.log('\n🎉 ALL 7 COMMUNITY, SUPPORT, SERVICES & AMBASSADOR TESTS PASSED!');
  } finally {
    server.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  }
};

runTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
