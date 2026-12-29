const express = require('express');
const {
  getOverview,
  getVerificationQueue,
  verifyListing,
  getModerationReviews,
  moderateReview,
  getUsers,
  toggleBlockUser,
  updateUserRole,
  getSettings,
  updateSettings,
  getSupportTickets,
  updateSupportTicket,
  getFeedbackOverview,
  getAuditLogs,
  exportReportCsv,
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Strictly protect ALL admin routes with authentication + admin role guard
router.use(protect, authorize('admin'));

// Overview & Analytics
router.get('/overview', getOverview);

// Verification Queue
router.get('/verification-queue', getVerificationQueue);
router.patch('/listings/:id/verify', verifyListing);

// Review Moderation
router.get('/reviews', getModerationReviews);
router.patch('/reviews/:id/moderate', moderateReview);

// Users Management
router.get('/users', getUsers);
router.patch('/users/:id/block', toggleBlockUser);
router.patch('/users/:id/role', updateUserRole);

// Platform Settings (commission Rs 20-50 & subscription plan prices)
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

// Support Tickets & Feedback / CSAT
router.get('/support', getSupportTickets);
router.patch('/support/:id', updateSupportTicket);
router.get('/feedback', getFeedbackOverview);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

// CSV Report Exports
router.get('/export/:type', exportReportCsv);

module.exports = router;
