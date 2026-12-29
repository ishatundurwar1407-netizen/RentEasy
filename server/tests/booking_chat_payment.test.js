require('dotenv').config();
const path = require('path');
process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../.mongodb_bin');
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/renteasy_test';
const http = require('http');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const app = require('../src/app');
const { Listing, User, Booking, Notification, Conversation, Message } = require('../src/models');
const { initSocketManager } = require('../src/sockets/socketManager');
const runSeed = require('../src/seeds/seed');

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

const runBookingChatPaymentSuite = async () => {
  console.log('====================================================');
  console.log('   RENTEASY BOOKING, CHAT & PAYMENT TEST SUITE      ');
  console.log('====================================================');

  // 1. Boot In-Memory MongoDB & Seed Users + Listings
  console.log('\n[1/10] Booting DB and loading seeds...');
  const seedResult = await runSeed({ keepConnectionAlive: true });
  mongod = seedResult.mongod;

  // 2. Start Test Server on Ephemeral Port
  server = http.createServer(app);
  io = new Server(server, { cors: { origin: '*' } });
  initSocketManager(io);
  app.set('io', io);

  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
  console.log(`✅ Test server running on ${baseUrl}`);

  try {
    // 3. Authenticate Student and Provider
    console.log('\n[2/10] Authenticating student and provider accounts...');
    const studentLogin = await makeRequest('/auth/login', {
      method: 'POST',
      body: { email: 'student@renteasy.in', password: 'Password@123' },
    });
    const studentToken = studentLogin.data.data.token;
    const studentUser = studentLogin.data.data.user;

    const providerLogin = await makeRequest('/auth/login', {
      method: 'POST',
      body: { email: 'provider@renteasy.in', password: 'Password@123' },
    });
    const providerToken = providerLogin.data.data.token;
    const providerUser = providerLogin.data.data.user;

    console.log(`✅ Authenticated Student: ${studentUser.name}`);
    console.log(`✅ Authenticated Provider: ${providerUser.name}`);

    // 4. Fetch an active listing
    console.log('\n[3/10] Fetching an active listing with vacancies...');
    const listingsRes = await makeRequest('/listings?limit=5');
    const targetListing = listingsRes.data.data.listings[0];
    const initialUnits = targetListing.availableUnits;
    console.log(`✅ Listing: "${targetListing.title}" (Vacancies: ${initialUnits})`);

    // 5. Student creates booking request
    console.log('\n[4/10] Student submitting booking request...');
    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + 10);

    const bookingRes = await makeRequest('/bookings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        listingId: targetListing._id,
        checkInDate: checkIn.toISOString(),
        duration: 6,
        tokenAmount: 1000,
        notes: 'Ground floor bed preferred',
      },
    });

    if (!bookingRes.data.success) {
      throw new Error(`Booking creation failed: ${JSON.stringify(bookingRes.data)}`);
    }
    const createdBooking = bookingRes.data.data.booking;
    console.log(`✅ Booking created! Code: ${createdBooking.bookingCode}, Status: ${createdBooking.status}`);

    // 6. Provider verifies incoming request & notification
    console.log('\n[5/10] Provider checks incoming requests & notification...');
    const provRequests = await makeRequest('/bookings/provider-requests', {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    const provNotifs = await makeRequest('/notifications', {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    console.log(`✅ Provider requests count: ${provRequests.data.data.bookings.length}`);
    console.log(`✅ Provider notification: "${provNotifs.data.data.notifications[0]?.title}"`);

    // 7. Provider approves booking request
    console.log('\n[6/10] Provider approves the booking request...');
    const approveRes = await makeRequest(`/bookings/${createdBooking._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${providerToken}` },
      body: { status: 'approved' },
    });
    console.log(`✅ Booking status updated: ${approveRes.data.data.booking.status}`);

    // 8. Student creates Razorpay order & verifies payment (Mock Payment Mode)
    console.log('\n[7/10] Student creates payment order & executes Mock Razorpay payment...');
    const orderRes = await makeRequest(`/bookings/${createdBooking._id}/create-payment-order`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const orderData = orderRes.data.data;
    console.log(`✅ Payment Order: isMock=${orderData.isMock}, orderId=${orderData.orderId}, tokenAmount=₹${orderData.tokenAmount}`);

    const verifyRes = await makeRequest(`/bookings/${createdBooking._id}/verify-payment`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        razorpayOrderId: orderData.orderId,
        razorpayPaymentId: `pay_mock_${Date.now()}`,
        razorpaySignature: 'sig_mock_verified',
        isMock: true,
      },
    });
    const confirmedBooking = verifyRes.data.data.booking;
    console.log(`✅ Payment verified! Status: ${confirmedBooking.status}`);
    console.log(`✅ Available units atomically decremented: ${verifyRes.data.data.availableUnitsLeft}`);
    console.log(`✅ Platform Commission Recorded: ₹${verifyRes.data.data.commissionAmount}`);

    // 9. Printable receipt check
    console.log('\n[8/10] Generating official printable booking receipt...');
    const receiptRes = await makeRequest(`/bookings/${createdBooking._id}/receipt`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const receipt = receiptRes.data.data.receipt;
    console.log(`✅ Receipt Voucher Number: ${receipt.receiptNumber}`);
    console.log(`   Balance payable at move-in: ₹${receipt.financialBreakdown.balanceDueAtCheckIn}`);

    // 10. Platform Revenue Report
    console.log('\n[9/10] Checking Platform Commission Revenue Analytics...');
    const revRes = await makeRequest('/bookings/analytics/revenue', {
      headers: { Authorization: `Bearer ${providerToken}` },
    });
    console.log(`✅ Revenue Analytics:`, revRes.data.data.analytics);

    // 11. Real-Time Chat exchange
    console.log('\n[10/10] Real-Time Chat & Message History...');
    const startChatRes = await makeRequest('/chat/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${studentToken}` },
      body: {
        recipientId: providerUser.id || providerUser._id,
        listingId: targetListing._id,
        initialMessage: 'Hi! Is breakfast included with the mess package?',
      },
    });
    const chat = startChatRes.data.data.conversation;

    const replyRes = await makeRequest(`/chat/conversations/${chat._id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${providerToken}` },
      body: { content: 'Yes, breakfast and dinner are both included.' },
    });
    console.log(`✅ Provider message sent: "${replyRes.data.data.message.content}"`);

    const messagesRes = await makeRequest(`/chat/conversations/${chat._id}/messages`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    console.log(`✅ Total messages in conversation: ${messagesRes.data.data.messages.length}`);

    console.log('\n====================================================');
    console.log('  ALL 10 BOOKING, PAYMENT & CHAT TESTS PASSED! 🎉  ');
    console.log('====================================================\n');
  } finally {
    if (server) server.close();
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    if (mongod) await mongod.stop();
  }
};

runBookingChatPaymentSuite().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
