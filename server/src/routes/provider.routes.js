const express = require('express');
const {
  getProviderOverview,
  getProviderListings,
  toggleListingBoost,
  getProviderReviews,
  getProviderEarnings,
  getVerificationStatus,
  submitVerificationDocs,
} = require('../controllers/provider.controller');
const { protect, authorize } = require('../middleware/auth.middleware');
const { uploadVerificationDocs } = require('../utils/fileUpload');

const router = express.Router();

// All provider dashboard routes require authenticated provider role
router.use(protect, authorize('provider'));

router.get('/overview', getProviderOverview);
router.get('/listings', getProviderListings);
router.patch('/listings/:id/boost', toggleListingBoost);
router.get('/reviews', getProviderReviews);
router.get('/earnings', getProviderEarnings);
router.get('/verification', getVerificationStatus);
router.post('/verification', uploadVerificationDocs, submitVerificationDocs);

module.exports = router;
