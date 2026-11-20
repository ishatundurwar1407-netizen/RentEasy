const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const listingRoutes = require('./listing.routes');

const router = express.Router();

// Mount Routes
router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/listings', listingRoutes);

module.exports = router;
