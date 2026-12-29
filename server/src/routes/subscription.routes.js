const express = require('express');
const {
  getPlans,
  getMySubscription,
  switchToFreePlan,
  createSubscriptionOrder,
  verifySubscriptionPayment,
} = require('../controllers/subscription.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Public plan catalog
router.get('/plans', getPlans);

// Provider-only subscription management
router.get('/me', protect, authorize('provider'), getMySubscription);
router.post('/switch-free', protect, authorize('provider'), switchToFreePlan);
router.post('/create-order', protect, authorize('provider'), createSubscriptionOrder);
router.post('/verify-payment', protect, authorize('provider'), verifySubscriptionPayment);

module.exports = router;
