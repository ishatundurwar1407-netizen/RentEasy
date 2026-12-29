const express = require('express');
const { listingController } = require('../controllers');
const { protect, authorize, optionalAuth } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');
const { uploadListingImages } = require('../utils/fileUpload');
const {
  createListingValidation,
  queryListingsValidation,
  updateAvailabilityValidation,
} = require('../validations/listing.validation');

const router = express.Router();

// 1. Public Discovery Endpoints
router.get('/', queryListingsValidation, validate, listingController.getListings);
router.get('/featured', listingController.getFeaturedListings);
router.get('/categories', listingController.getCategoryStats);
router.get('/:id', optionalAuth, listingController.getListingById);
router.get('/:id/availability', listingController.getListingAvailability);

// 2. Protected Provider & Admin CRUD Endpoints
router.post(
  '/',
  protect,
  authorize('provider', 'admin'),
  uploadListingImages,
  createListingValidation,
  validate,
  listingController.createListing
);

router.put(
  '/:id',
  protect,
  authorize('provider', 'admin'),
  uploadListingImages,
  listingController.updateListing
);

router.delete(
  '/:id',
  protect,
  authorize('provider', 'admin'),
  listingController.deleteListing
);

// 3. Availability Management (Real-time Socket.io Trigger)
router.patch(
  '/:id/availability',
  protect,
  authorize('provider', 'admin'),
  updateAvailabilityValidation,
  validate,
  listingController.updateListingAvailability
);

// 4. Save / Bookmark Listing
router.post(
  '/:id/save',
  protect,
  listingController.toggleSaveListing
);

module.exports = router;
