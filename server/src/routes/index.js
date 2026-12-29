const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const listingRoutes = require('./listing.routes');
const reviewRoutes = require('./review.routes');
const bookingRoutes = require('./booking.routes');
const chatRoutes = require('./chat.routes');
const notificationRoutes = require('./notification.routes');
const recommendationRoutes = require('./recommendation.routes');
const providerRoutes = require('./provider.routes');
const subscriptionRoutes = require('./subscription.routes');
const adminRoutes = require('./admin.routes');
const communityRoutes = require('./community.routes');
const supportRoutes = require('./support.routes');
const ambassadorRoutes = require('./ambassador.routes');

const router = express.Router();

// Mount Routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/listings', listingRoutes);
router.use('/reviews', reviewRoutes);
router.use('/bookings', bookingRoutes);
router.use('/chat', chatRoutes);
router.use('/notifications', notificationRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/provider', providerRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/admin', adminRoutes);
router.use('/community', communityRoutes);
router.use('/support', supportRoutes);
router.use('/ambassador', ambassadorRoutes);

module.exports = router;
