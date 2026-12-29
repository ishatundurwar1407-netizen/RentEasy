const express = require('express');
const {
  getReviewsForListing,
  getMyReviews,
  checkReviewEligibility,
  createReview,
  replyToReview,
  voteHelpful,
  reportReview,
  deleteReview,
} = require('../controllers/review.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Public: Get reviews for a listing
router.get('/listing/:listingId', getReviewsForListing);

// Protected: Get authenticated student's own reviews
router.get('/my-reviews', protect, authorize('student'), getMyReviews);

// Protected: Check if student can review this listing
router.get('/eligibility/:listingId', protect, authorize('student'), checkReviewEligibility);

// Protected: Submit review (Gated to student with completed booking)
router.post('/', protect, authorize('student'), createReview);

// Protected: Host reply to a review
router.post('/:id/reply', protect, authorize('provider', 'admin'), replyToReview);

// Protected: Helpful vote toggle
router.post('/:id/vote-helpful', protect, voteHelpful);

// Protected: Report abuse
router.post('/:id/report', protect, reportReview);

// Protected: Delete review
router.delete('/:id', protect, deleteReview);

module.exports = router;
