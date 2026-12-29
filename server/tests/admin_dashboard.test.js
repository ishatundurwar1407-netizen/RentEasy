require('dotenv').config();
const assert = require('assert');
const http = require('http');
const path = require('path');
const mongoose = require('mongoose');
const app = require('../src/app');
const {
  User,
  Listing,
  Booking,
  Review,
  Notification,
  SupportTicket,
  Feedback,
  AuditLog,
} = require('../src/models');
const runSeed = require('../src/seeds/seed');
const { ensureDefaultPlans } = require('../src/services/subscription.service');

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

const runAdminTests = async () => {
  console.log('====================================================');
  console.log('        RENTEASY ADMIN DASHBOARD TEST SUITE         ');
  console.log('====================================================');

  const seedResult = await runSeed({ keepConnectionAlive: true });
  mongod = seedResult.mongod;

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;

  try {
    // 1. Login student, provider, and admin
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

    assert.strictEqual(adminLogin.status, 200, 'Admin login failed');
    const studentAuth = { Authorization: `Bearer ${studentLogin.data.data.token}` };
    const providerAuth = { Authorization: `Bearer ${providerLogin.data.data.token}` };
    const adminAuth = { Authorization: `Bearer ${adminLogin.data.data.token}` };
    const adminId = adminLogin.data.data.user._id || adminLogin.data.data.user.id;
    const studentId = studentLogin.data.data.user._id || studentLogin.data.data.user.id;
    const providerId = providerLogin.data.data.user._id || providerLogin.data.data.user.id;

    // 2. RBAC enforcement
    const unauthOverview = await jsonRequest('/admin/overview');
    assert.strictEqual(unauthOverview.status, 401, 'Expected 401 without token');
    const studentOverview = await jsonRequest('/admin/overview', { headers: studentAuth });
    assert.strictEqual(studentOverview.status, 403, 'Expected 403 for student');
    const providerSettings = await jsonRequest('/admin/settings', { headers: providerAuth });
    assert.strictEqual(providerSettings.status, 403, 'Expected 403 for provider');
    const studentVerify = await jsonRequest('/admin/verification-queue', { headers: studentAuth });
    assert.strictEqual(studentVerify.status, 403, 'Expected 403 for student on queue');
    console.log('✅ [1/9] Admin RBAC blocks unauthenticated, student, and provider access.');

    // 3. Overview KPIs + CAC calculation + date filters
    const overviewRes = await jsonRequest('/admin/overview?range=30d&cac=1000', {
      headers: adminAuth,
    });
    assert.strictEqual(overviewRes.status, 200);
    const { kpis, cac, charts } = overviewRes.data.data;
    assert.ok(kpis.activeUsers >= 3, 'Expected activeUsers >= 3');
    assert.ok(kpis.verifiedListings >= 1, 'Expected verifiedListings >= 1');
    assert.ok(kpis.totalBookings >= 2, 'Expected totalBookings >= 2');
    assert.strictEqual(cac.marketingSpend, 1000, 'CAC marketing spend override failed');
    assert.ok(cac.cacPerUser > 0, 'CAC per user should be > 0');
    assert.ok(Array.isArray(charts.monthlySeries) && charts.monthlySeries.length === 6);
    console.log('✅ [2/9] Overview KPIs, CAC calculation, and chart series verified.');

    // 4. Verification Queue: approve, reject (requires reason), request_info
    const queueRes = await jsonRequest('/admin/verification-queue?status=pending', {
      headers: adminAuth,
    });
    assert.strictEqual(queueRes.status, 200);
    const pendingListings = queueRes.data.data.listings;
    assert.ok(pendingListings.length >= 2, 'Expected at least 2 pending listings from seed');

    const firstListing = pendingListings[0];
    const secondListing = pendingListings[1];

    // Approve first listing
    const approveRes = await jsonRequest(`/admin/listings/${firstListing._id}/verify`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { action: 'approve', auditChecklist: { documentsVerified: true } },
    });
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.data.data.listing.verificationStatus, 'verified');

    const approvedNotif = await Notification.findOne({
      recipient: providerId,
      type: 'listing_verified',
    });
    assert.ok(approvedNotif, 'Provider should receive listing_verified notification');

    // Reject without reason should fail 400
    const badReject = await jsonRequest(`/admin/listings/${secondListing._id}/verify`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { action: 'reject', reason: '' },
    });
    assert.strictEqual(badReject.status, 400, 'Reject without reason must return 400');

    // Request more info on second listing
    const infoRes = await jsonRequest(`/admin/listings/${secondListing._id}/verify`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { action: 'request_info', reason: 'Please upload updated electricity bill.' },
    });
    assert.strictEqual(infoRes.status, 200);
    assert.strictEqual(infoRes.data.data.listing.verificationStatus, 'info_requested');

    // Reject second listing with reason
    const rejectRes = await jsonRequest(`/admin/listings/${secondListing._id}/verify`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { action: 'reject', reason: 'Address mismatch on document.' },
    });
    assert.strictEqual(rejectRes.status, 200);
    assert.strictEqual(rejectRes.data.data.listing.verificationStatus, 'rejected');
    console.log('✅ [3/9] Verification queue approve/request_info/reject & notifications verified.');

    // 5. Review Moderation: hide & restore
    const sampleReview = await Review.findOne({});
    assert.ok(sampleReview, 'Seeded review missing');
    sampleReview.reportedCount = 2;
    await sampleReview.save();

    const modListRes = await jsonRequest('/admin/reviews?filter=reported', { headers: adminAuth });
    assert.strictEqual(modListRes.status, 200);
    assert.ok(modListRes.data.data.reviews.length >= 1, 'Expected reported review in queue');

    const hideRes = await jsonRequest(`/admin/reviews/${sampleReview._id}/moderate`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { action: 'hide', reason: 'Inappropriate language' },
    });
    assert.strictEqual(hideRes.status, 200);
    assert.strictEqual(hideRes.data.data.review.isHidden, true);

    const restoreRes = await jsonRequest(`/admin/reviews/${sampleReview._id}/moderate`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { action: 'restore' },
    });
    assert.strictEqual(restoreRes.status, 200);
    assert.strictEqual(restoreRes.data.data.review.isHidden, false);
    console.log('✅ [4/9] Review moderation hide and restore verified.');

    // 6. Users: self-protection, block/unblock (JWT rejected when blocked), role change
    const selfBlock = await jsonRequest(`/admin/users/${adminId}/block`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { isBlocked: true },
    });
    assert.strictEqual(selfBlock.status, 400, 'Admin cannot block self');

    const selfDemote = await jsonRequest(`/admin/users/${adminId}/role`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { role: 'student' },
    });
    assert.strictEqual(selfDemote.status, 400, 'Admin cannot demote self');

    const blockRes = await jsonRequest(`/admin/users/${studentId}/block`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { isBlocked: true, reason: 'Test suspension' },
    });
    assert.strictEqual(blockRes.status, 200);
    assert.strictEqual(blockRes.data.data.user.isBlocked, true);

    // Blocked user JWT must immediately fail protect middleware
    const blockedAccess = await jsonRequest('/auth/me', { headers: studentAuth });
    assert.strictEqual(blockedAccess.status, 403, 'Blocked user JWT must return 403');

    const unblockRes = await jsonRequest(`/admin/users/${studentId}/block`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { isBlocked: false },
    });
    assert.strictEqual(unblockRes.status, 200);
    assert.strictEqual(unblockRes.data.data.user.isBlocked, false);

    // Role change round-trip
    const roleRes = await jsonRequest(`/admin/users/${studentId}/role`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { role: 'provider' },
    });
    assert.strictEqual(roleRes.status, 200);
    assert.strictEqual(roleRes.data.data.user.role, 'provider');
    await jsonRequest(`/admin/users/${studentId}/role`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { role: 'student' },
    });
    console.log('✅ [5/9] User block/unblock (immediate JWT block) and role change verified.');

    // 7. Settings: commission strictly 20-50 and plan prices persist across ensureDefaultPlans()
    const badLow = await jsonRequest('/admin/settings', {
      method: 'PUT',
      headers: adminAuth,
      body: { commissionAmount: 10 },
    });
    assert.strictEqual(badLow.status, 400, 'Commission < 20 must fail');
    const badHigh = await jsonRequest('/admin/settings', {
      method: 'PUT',
      headers: adminAuth,
      body: { commissionAmount: 75 },
    });
    assert.strictEqual(badHigh.status, 400, 'Commission > 50 must fail');

    const updateSettingsRes = await jsonRequest('/admin/settings', {
      method: 'PUT',
      headers: adminAuth,
      body: {
        commissionAmount: 42,
        cacAmount: 5000,
        plans: [
          { tier: 'basic', price: 599 },
          { tier: 'premium', price: 1199 },
        ],
      },
    });
    assert.strictEqual(updateSettingsRes.status, 200);
    assert.strictEqual(updateSettingsRes.data.data.settings.commissionAmount, 42);

    const plansAfterEnsure = await ensureDefaultPlans();
    const basicPlan = plansAfterEnsure.find((p) => p.tier === 'basic');
    assert.strictEqual(basicPlan.price, 599, 'Admin-edited plan price must not be overwritten');
    console.log('✅ [6/9] Settings validation (Rs 20-50) and persisted plan prices verified.');

    // 8. Support tickets & CSAT feedback overview
    const sampleBooking = await Booking.findOne({});
    const ticket = await SupportTicket.create({
      user: studentId,
      subject: 'Deposit refund question',
      message: 'When will my token be refunded?',
      category: 'deposit_refund',
      priority: 'high',
    });
    await Feedback.create({
      booking: sampleBooking._id,
      user: studentId,
      score: 5,
      photosMatchedReality: true,
      comments: 'Great verified stay!',
    });

    const ticketsRes = await jsonRequest('/admin/support', { headers: adminAuth });
    assert.strictEqual(ticketsRes.status, 200);
    assert.strictEqual(ticketsRes.data.data.counts.open, 1);

    const patchTicketRes = await jsonRequest(`/admin/support/${ticket._id}`, {
      method: 'PATCH',
      headers: adminAuth,
      body: { status: 'resolved', resolutionNotes: 'Refund processed in 2 business days.' },
    });
    assert.strictEqual(patchTicketRes.status, 200);
    assert.strictEqual(patchTicketRes.data.data.ticket.status, 'resolved');

    const feedbackRes = await jsonRequest('/admin/feedback', { headers: adminAuth });
    assert.strictEqual(feedbackRes.status, 200);
    assert.strictEqual(feedbackRes.data.data.summary.avgScore, 5);
    assert.strictEqual(feedbackRes.data.data.summary.matchedRealityPct, 100);
    console.log('✅ [7/9] Support tickets and CSAT feedback overview verified.');

    // 9. CSV export & Audit log completeness
    const csvRes = await fetch(`${baseUrl}/admin/export/bookings`, { headers: adminAuth });
    assert.strictEqual(csvRes.status, 200);
    assert.ok(csvRes.headers.get('content-type').includes('text/csv'));
    const csvText = await csvRes.text();
    assert.ok(csvText.includes('Booking Code'), 'CSV header missing');

    const auditRes = await jsonRequest('/admin/audit-logs?limit=100', { headers: adminAuth });
    assert.strictEqual(auditRes.status, 200);
    const loggedActions = new Set(auditRes.data.data.logs.map((l) => l.action));
    for (const expectedAction of [
      'listing_approved',
      'listing_info_requested',
      'listing_rejected',
      'review_hidden',
      'review_restored',
      'user_blocked',
      'user_unblocked',
      'user_role_changed',
      'settings_updated',
      'support_ticket_updated',
      'report_exported_csv',
    ]) {
      assert.ok(loggedActions.has(expectedAction), `Missing audit action: ${expectedAction}`);
    }
    console.log('✅ [8/9] CSV report export verified.');
    console.log(`✅ [9/9] Audit log captured all ${loggedActions.size} distinct admin actions.`);

    console.log('\n🎉 ALL 9 ADMIN DASHBOARD TESTS PASSED!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  }
};

runAdminTests().catch((err) => {
  console.error('❌ Admin test failed:', err);
  process.exit(1);
});
