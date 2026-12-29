const express = require('express');
const {
  applyAmbassador,
  getMyApplication,
} = require('../controllers/ambassador.controller');
const { protect, optionalAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/apply', optionalAuth, applyAmbassador);
router.get('/me', protect, getMyApplication);

module.exports = router;
