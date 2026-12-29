const request = require('supertest');
const {
  app,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedTestUsers,
  seedTestListings,
  Listing,
} = require('./testHelper');

describe('Payments API (/api/v1/bookings/:id/*-payment & analytics)', () => {
  let users;
  let listings;
  let originalKeyId;
  let originalKeySecret;

  beforeAll(async () => {
    originalKeyId = process.env.RAZORPAY_KEY_ID;
    originalKeySecret = process.env.RAZORPAY_KEY_SECRET;
    await setupTestDB();
  });

  beforeEach(async () => {
    process.env.RAZORPAY_KEY_ID = 'rzp_test_placeholder_mock';
    process.env.RAZORPAY_KEY_SECRET = 'placeholder_secret';
    await clearTestDB();
    users = await seedTestUsers();
    listings = await seedTestListings(users.provider._id);
  });

  afterAll(async () => {
    process.env.RAZORPAY_KEY_ID = originalKeyId;
    process.env.RAZORPAY_KEY_SECRET = originalKeySecret;
    await teardownTestDB();
  });

  const createApprovedBooking = async () => {
    const createRes = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 3).toISOString(),
        tokenAmount: 1000,
      });
    const bookingId = createRes.body.data.booking._id;
    await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${users.providerToken}`)
      .send({ status: 'approved' });
    return bookingId;
  };

  test('Full mock payment flow decrements inventory, prevents double payment, and restores on cancel', async () => {
    const bookingId = await createApprovedBooking();
    const initialUnits = listings[0].availableUnits;

    // 1. Other student cannot create order
    const forbiddenOrder = await request(app)
      .post(`/api/v1/bookings/${bookingId}/create-payment-order`)
      .set('Authorization', `Bearer ${users.otherStudentToken}`);
    expect(forbiddenOrder.status).toBe(403);

    // 2. Owning student creates mock payment order
    const orderRes = await request(app)
      .post(`/api/v1/bookings/${bookingId}/create-payment-order`)
      .set('Authorization', `Bearer ${users.studentToken}`);
    expect(orderRes.status).toBe(200);
    expect(orderRes.body.data.isMock).toBe(true);
    expect(orderRes.body.data.amount).toBe(1000 * 100);

    // 3. Verify payment -> paid + atomic decrement
    const verifyRes = await request(app)
      .post(`/api/v1/bookings/${bookingId}/verify-payment`)
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        razorpayOrderId: orderRes.body.data.orderId,
        razorpayPaymentId: 'pay_mock_test_001',
        razorpaySignature: 'sig_mock_verified',
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.booking.status).toBe('paid');
    expect(verifyRes.body.data.availableUnitsLeft).toBe(initialUnits - 1);

    // 4. Double payment rejected
    const doublePay = await request(app)
      .post(`/api/v1/bookings/${bookingId}/verify-payment`)
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({ razorpayOrderId: orderRes.body.data.orderId });
    expect(doublePay.status).toBe(400);

    // 5. Revenue analytics accessible to admin/provider, forbidden to student
    const studentAnalytics = await request(app)
      .get('/api/v1/bookings/analytics/revenue')
      .set('Authorization', `Bearer ${users.studentToken}`);
    expect(studentAnalytics.status).toBe(403);

    const adminAnalytics = await request(app)
      .get('/api/v1/bookings/analytics/revenue')
      .set('Authorization', `Bearer ${users.adminToken}`);
    expect(adminAnalytics.status).toBe(200);
    expect(adminAnalytics.body.data.analytics.totalBookings).toBe(1);
    expect(adminAnalytics.body.data.analytics.totalTokenVolume).toBe(1000);

    // 6. Cancel paid booking restores inventory & marks refunded
    const cancelRes = await request(app)
      .post(`/api/v1/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({ reason: 'Changed college plan' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.booking.paymentDetails.paymentStatus).toBe('refunded');

    const refreshedListing = await Listing.findById(listings[0]._id);
    expect(refreshedListing.availableUnits).toBe(initialUnits);
  });

  test('Client cannot bypass HMAC verification by passing isMock:true when real keys are configured', async () => {
    const bookingId = await createApprovedBooking();

    // Simulate real production Razorpay keys
    process.env.RAZORPAY_KEY_ID = 'rzp_live_simulated_key_12345';
    process.env.RAZORPAY_KEY_SECRET = 'super_secret_hmac_key_67890';

    const bypassRes = await request(app)
      .post(`/api/v1/bookings/${bookingId}/verify-payment`)
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        razorpayOrderId: 'order_real_123',
        razorpayPaymentId: 'pay_fake_123',
        razorpaySignature: 'forged_sig',
        isMock: true,
      });
    expect(bypassRes.status).toBe(400);
    expect(bypassRes.body.error.message).toMatch(/Invalid payment signature/i);
  });
});
