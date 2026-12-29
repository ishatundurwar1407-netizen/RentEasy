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

describe('Listings API (/api/v1/listings)', () => {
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

  test('GET /listings returns paginated results and caches repeated queries', async () => {
    const first = await request(app).get('/api/v1/listings?page=1&limit=10');
    expect(first.status).toBe(200);
    expect(first.body.data.listings).toHaveLength(3);
    expect(first.headers['x-cache']).toBe('MISS');

    // Featured listing should be sorted first
    expect(first.body.data.listings[0].isFeatured).toBe(true);

    // Public response must NOT expose private KYC docs or passwordHash
    const provider = first.body.data.listings[0].provider;
    expect(provider.passwordHash).toBeUndefined();
    expect(provider.providerDetails?.idDocumentUrl).toBeUndefined();
    expect(provider.providerDetails?.propertyProofUrl).toBeUndefined();

    const second = await request(app).get('/api/v1/listings?page=1&limit=10');
    expect(second.status).toBe(200);
    expect(second.headers['x-cache']).toBe('HIT');
  });

  test('GET /listings supports category, price, verified, and gender filters', async () => {
    const verifiedOnly = await request(app).get('/api/v1/listings?verifiedOnly=true');
    expect(verifiedOnly.status).toBe(200);
    expect(verifiedOnly.body.data.listings.every((l) => l.verificationStatus === 'verified')).toBe(true);

    const budgetMess = await request(app).get('/api/v1/listings?category=mess&maxPrice=3000');
    expect(budgetMess.status).toBe(200);
    expect(budgetMess.body.data.listings).toHaveLength(1);
    expect(budgetMess.body.data.listings[0].category).toBe('mess');

    const girlsOnly = await request(app).get('/api/v1/listings?genderType=girls');
    expect(girlsOnly.status).toBe(200);
    expect(girlsOnly.body.data.listings.some((l) => l.title === 'Radha Girls Hostel')).toBe(true);
  });

  test('GET /listings/featured and /listings/categories return cached summaries', async () => {
    const feat1 = await request(app).get('/api/v1/listings/featured');
    expect(feat1.status).toBe(200);
    expect(feat1.headers['x-cache']).toBe('MISS');
    expect(feat1.body.data.listings.length).toBeGreaterThanOrEqual(1);

    const feat2 = await request(app).get('/api/v1/listings/featured');
    expect(feat2.headers['x-cache']).toBe('HIT');

    const catRes = await request(app).get('/api/v1/listings/categories');
    expect(catRes.status).toBe(200);
    expect(catRes.body.data.categories.pg.count).toBe(1);
    expect(catRes.body.data.categories.mess.count).toBe(1);
  });

  test('GET /listings/:id returns detail without leaking provider KYC docs', async () => {
    const res = await request(app).get(`/api/v1/listings/${listings[0]._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.listing.title).toBe('Sai Krupa Boys PG');
    expect(res.body.data.listing.provider.providerDetails?.idDocumentUrl).toBeUndefined();
    expect(res.body.data.listing.provider.providerDetails?.propertyProofUrl).toBeUndefined();
  });

  test('POST /listings enforces RBAC (student forbidden) and invalidates cache', async () => {
    // Prime cache first
    await request(app).get('/api/v1/listings?page=1&limit=10');

    const studentRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${users.studentToken}`)
      .send({ title: 'Unauthorized PG' });
    expect(studentRes.status).toBe(403);

    // Use otherProvider so Free plan (1 listing limit) is satisfied
    const providerRes = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${users.otherProviderToken}`)
      .send({
        title: 'Fresh Verified PG',
        category: 'pg',
        description: 'Spacious newly furnished student PG near MITAOE campus with high-speed WiFi.',
        price: 5200,
        priceUnit: 'month',
        address: 'Near Bus Stand, Alandi, Pune',
        coordinates: [73.891, 18.675],
      });
    expect(providerRes.status).toBe(201);

    // Cache should have been invalidated by creation
    const afterRes = await request(app).get('/api/v1/listings?page=1&limit=10');
    expect(afterRes.headers['x-cache']).toBe('MISS');
    expect(afterRes.body.data.listings).toHaveLength(4);
  });

  test('PUT & DELETE /listings/:id enforce ownership and reject XSS payloads', async () => {
    const otherRes = await request(app)
      .put(`/api/v1/listings/${listings[0]._id}`)
      .set('Authorization', `Bearer ${users.otherProviderToken}`)
      .send({ title: 'Hijacked Listing' });
    expect(otherRes.status).toBe(403);

    const xssRes = await request(app)
      .put(`/api/v1/listings/${listings[0]._id}`)
      .set('Authorization', `Bearer ${users.providerToken}`)
      .send({ title: 'Safe Title <script>alert(1)</script>' });
    expect(xssRes.status).toBe(200);
    expect(xssRes.body.data.listing.title).not.toContain('<script>');

    const delRes = await request(app)
      .delete(`/api/v1/listings/${listings[0]._id}`)
      .set('Authorization', `Bearer ${users.providerToken}`);
    expect(delRes.status).toBe(200);

    const archived = await Listing.findById(listings[0]._id);
    expect(archived.status).toBe('archived');
  });

  test('POST /listings rejects disguised non-image file uploads', async () => {
    const fakePngBuffer = Buffer.from('<script>alert("xss")</script>');
    const res = await request(app)
      .post('/api/v1/listings')
      .set('Authorization', `Bearer ${users.otherProviderToken}`)
      .field('title', 'Upload Validation PG')
      .field('category', 'pg')
      .field('description', 'Testing strict magic byte file validation for listing uploads.')
      .field('price', '5000')
      .field('address', 'Alandi, Pune')
      .field('coordinates', JSON.stringify([73.891, 18.675]))
      .attach('images', fakePngBuffer, {
        filename: 'evil.png',
        contentType: 'image/png',
      });
    expect(res.status).toBe(400);
  });
});
