const express = require('express');
const {
  getFaqs,
  createTicket,
  getMyTickets,
  getEligibleCsatBookings,
  submitFeedback,
  submitContactMessage,
} = require('../controllers/support.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

// Public FAQ & contact endpoints
router.get('/faqs', getFaqs);
router.post('/contact', submitContactMessage);

// Authenticated support tickets & CSAT feedback
router.post('/tickets', protect, createTicket);
router.get('/tickets/my', protect, getMyTickets);
router.get('/csat/eligible', protect, getEligibleCsatBookings);
router.post('/feedback', protect, submitFeedback);

module.exports = router;
