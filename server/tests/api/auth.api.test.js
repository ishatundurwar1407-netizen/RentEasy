const request = require('supertest');
const jwt = require('jsonwebtoken');
const {
  app,
  setupTestDB,
  clearTestDB,
  teardownTestDB,
  seedTestUsers,
  User,
} = require('./testHelper');

describe('Auth & Security API (/api/v1/auth)', () => {
  let users;

  beforeAll(async () => {
    await setupTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    users = await seedTestUsers();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  test('POST /register creates a new student account and returns JWT', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Neha Shinde',
      email: 'neha@mitaoe.ac.in',
      password: 'Password@123',
      role: 'student',
      phone: '9823077889',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('POST /register rejects duplicate email and role escalation to admin', async () => {
    const dupRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Dup User',
      email: 'student@test.renteasy.in',
      password: 'Password@123',
      role: 'student',
    });
    expect(dupRes.status).toBe(400);

    const escRes = await request(app).post('/api/v1/auth/register').send({
      name: 'Hacker',
      email: 'hacker@mitaoe.ac.in',
      password: 'Password@123',
      role: 'admin',
    });
    expect(escRes.status).toBe(400);
  });

  test('POST /login authenticates valid credentials and rejects wrong password', async () => {
    const okRes = await request(app).post('/api/v1/auth/login').send({
      email: 'student@test.renteasy.in',
      password: 'Password@123',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.token).toBeTruthy();

    const badRes = await request(app).post('/api/v1/auth/login').send({
      email: 'student@test.renteasy.in',
      password: 'WrongPassword!',
    });
    expect(badRes.status).toBe(401);
  });

  test('POST /login resists NoSQL operator injection payload', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: { $ne: '' },
        password: { $gt: '' },
      });
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.status).toBeLessThan(500);
  });

  test('GET /me validates Bearer JWT and blocks tampered or blocked-user tokens', async () => {
    const missingRes = await request(app).get('/api/v1/auth/me');
    expect(missingRes.status).toBe(401);

    const forgedToken = jwt.sign(
      { id: users.admin._id, role: 'admin' },
      'wrong_secret_key_forged_jwt_attempt',
      { issuer: 'renteasy-api', algorithm: 'HS256' }
    );
    const forgedRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${forgedToken}`);
    expect(forgedRes.status).toBe(401);

    const okRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${users.studentToken}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.email).toBe('student@test.renteasy.in');

    await User.findByIdAndUpdate(users.student._id, { isBlocked: true });
    const blockedRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${users.studentToken}`);
    expect(blockedRes.status).toBe(403);
  });

  test('POST /google blocks admin account takeover', async () => {
    const res = await request(app).post('/api/v1/auth/google').send({
      email: 'admin@test.renteasy.in',
      name: 'Fake Admin',
      firebaseUid: 'spoofed-uid-123',
    });
    expect(res.status).toBe(403);
  });

  test('Helmet security headers are set on API responses', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  test('Strict CORS blocks untrusted origins', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'https://evil-attacker.example');
    expect(res.status).toBe(403);
  });
});
