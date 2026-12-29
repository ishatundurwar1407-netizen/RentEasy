const request = require('supertest');
const {
  app,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedTestUsers,
  seedTestListings,
} = require('./testHelper');

describe('Bookings API (/api/v1/bookings)', () => {
  let users;
  let listings;

  beforeAll(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    users = await seedTestUsers();
    listings = await seedTestListings(users.provider._id);
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  test('POST /bookings creates booking for student, blocks duplicate & invalid tokenAmount', async () => {
    const invalidToken = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 3).toISOString(),
        tokenAmount: 5,
      });
    expect(invalidToken.status).toBe(400);

    const providerAttempt = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.providerToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      });
    expect(providerAttempt.status).toBe(403);

    const created = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 3).toISOString(),
        duration: 6,
        tokenAmount: 1000,
      });
    expect(created.status).toBe(201);
    expect(created.body.data.booking.status).toBe('requested');

    const dup = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      });
    expect(dup.status).toBe(400);
  });

  test('Provider approves booking, rejects unauthorized access, and student views receipt', async () => {
    const created = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 3).toISOString(),
        tokenAmount: 1000,
      });
    const bookingId = created.body.data.booking._id;

    // Student cannot access provider-requests
    const studentListRes = await request(app)
      .get('/api/v1/bookings/provider-requests')
      .set('Authorization', `Bearer ${users.studentToken}`);
    expect(studentListRes.status).toBe(403);

    // Other provider cannot approve
    const otherApprove = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${users.otherProviderToken}`)
      .send({ status: 'approved' });
    expect(otherApprove.status).toBe(403);

    // Owner provider approves
    const approve = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${users.providerToken}`)
      .send({ status: 'approved' });
    expect(approve.status).toBe(200);
    expect(approve.body.data.booking.status).toBe('approved');

    // Other student cannot read receipt
    const otherReceipt = await request(app)
      .get(`/api/v1/bookings/${bookingId}/receipt`)
      .set('Authorization', `Bearer ${users.otherStudentToken}`);
    expect(otherReceipt.status).toBe(403);

    // Owning student can read receipt
    const receipt = await request(app)
      .get(`/api/v1/bookings/${bookingId}/receipt`)
      .set('Authorization', `Bearer ${users.studentToken}`);
    expect(receipt.status).toBe(200);
    expect(receipt.body.data.receipt.financialBreakdown.tokenAdvancePaid).toBe(1000);
  });

  test('PATCH /bookings/:id/status rejects invalid status transitions', async () => {
    const created = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({
        listingId: listings[0]._id.toString(),
        checkInDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      });
    const bookingId = created.body.data.booking._id;

    const bad = await request(app)
      .patch(`/api/v1/bookings/${bookingId}/status`)
      .set('Authorization', `Bearer ${users.providerToken}`)
      .send({ status: 'hacked_status' });
    expect(bad.status).toBe(400);
  });
});
