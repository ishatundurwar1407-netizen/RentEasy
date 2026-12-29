const express = require('express');
const recommendationController = require('../controllers/recommendation.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// Personalized when signed in; falls back to popular listings near campus on cold start
router.get('/', optionalAuth, recommendationController.getRecommendations);

// Authenticated user's recently viewed history from ActivityLog
router.get('/recently-viewed', protect, recommendationController.getRecentlyViewed);

module.exports = router;
