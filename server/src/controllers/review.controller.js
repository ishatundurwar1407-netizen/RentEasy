const { Review, Listing, Booking } = require('../models');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Get all verified public reviews for a specific listing
 * @route   GET /api/v1/reviews/listing/:listingId
 * @access  Public
 */
const getReviewsForListing = asyncHandler(async (req, res, next) => {
  const { listingId } = req.params;
  const { page = 1, limit = 10, sort = 'newest' } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  let sortCriteria = { createdAt: -1 };
  if (sort === 'highest') sortCriteria = { rating: -1 };
  if (sort === 'lowest') sortCriteria = { rating: 1 };
  if (sort === 'helpful') sortCriteria = { helpfulCount: -1, createdAt: -1 };

  const matchQuery = {
    listing: listingId,
    isHidden: false,
  };

  const total = await Review.countDocuments(matchQuery);
  const reviews = await Review.find(matchQuery)
    .sort(sortCriteria)
    .skip(skip)
    .limit(limitNum)
    .populate('user', 'name avatar role college');

  // Compute category rating averages if reviews exist
  const aggregateStats = await Review.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: '$listing',
        avgRating: { $avg: '$rating' },
        avgCleanliness: { $avg: '$ratingBreakdown.cleanliness' },
        avgFood: { $avg: '$ratingBreakdown.food' },
        avgSafety: { $avg: '$ratingBreakdown.safety' },
        avgAmenities: { $avg: '$ratingBreakdown.amenities' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const summary = aggregateStats[0] || {
    avgRating: 0,
    avgCleanliness: 0,
    avgFood: 0,
    avgSafety: 0,
    avgAmenities: 0,
    totalReviews: 0,
  };

  return ApiResponse.success(
    res,
    {
      reviews,
      summary: {
        avgRating: summary.avgRating ? Math.round(summary.avgRating * 10) / 10 : 0,
        avgCleanliness: summary.avgCleanliness ? Math.round(summary.avgCleanliness * 10) / 10 : 0,
        avgFood: summary.avgFood ? Math.round(summary.avgFood * 10) / 10 : 0,
        avgSafety: summary.avgSafety ? Math.round(summary.avgSafety * 10) / 10 : 0,
        avgAmenities: summary.avgAmenities ? Math.round(summary.avgAmenities * 10) / 10 : 0,
        totalReviews: summary.totalReviews,
      },
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum) || 1,
        limit: limitNum,
      },
    },
    'Reviews retrieved successfully'
  );
});

/**
 * @desc    Check if authenticated student has a verified booking to review
 * @route   GET /api/v1/reviews/eligibility/:listingId
 * @access  Private (Student)
 */
const checkReviewEligibility = asyncHandler(async (req, res, next) => {
  const { listingId } = req.params;
  const studentId = req.user.id;

  // 1. Check if user already reviewed this listing
  const existingReview = await Review.findOne({
    user: studentId,
    listing: listingId,
  });

  if (existingReview) {
    return ApiResponse.success(
      res,
      {
        canReview: false,
        reason: 'ALREADY_REVIEWED',
        message: 'You have already shared a review for this property.',
        existingReview,
      },
      'Review eligibility verified'
    );
  }

  // 2. Check for completed or paid booking
  const verifiedBooking = await Booking.findOne({
    student: studentId,
    listing: listingId,
    status: { $in: ['paid', 'completed'] },
  }).sort({ createdAt: -1 });

  if (!verifiedBooking) {
    return ApiResponse.success(
      res,
      {
        canReview: false,
        reason: 'NO_VERIFIED_BOOKING',
        message: 'Only students with a completed booking or confirmed stay can review this property.',
      },
      'Review eligibility verified'
    );
  }

  return ApiResponse.success(
    res,
    {
      canReview: true,
      bookingId: verifiedBooking._id,
      bookingCode: verifiedBooking.bookingCode,
      message: 'You are verified to leave a stay review!',
    },
    'Review eligibility verified'
  );
});

/**
 * @desc    Create a stay-verified review
 * @route   POST /api/v1/reviews
 * @access  Private (Student only)
 */
const createReview = asyncHandler(async (req, res, next) => {
  const { listingId, rating, comment, photos = [], ratingBreakdown = {} } = req.body;
  const studentId = req.user.id;

  if (!listingId || !rating || !comment) {
    return next(new ApiError(400, 'Listing ID, rating (1-5), and review comment are required.'));
  }

  // 1. Verify that listing exists
  const listing = await Listing.findById(listingId);
  if (!listing) {
    return next(new ApiError(404, 'The target listing was not found.'));
  }

  // 2. Strictly check verified stay booking
  let booking = null;
  if (req.body.bookingId) {
    booking = await Booking.findOne({
      _id: req.body.bookingId,
      student: studentId,
      listing: listingId,
      status: { $in: ['paid', 'completed'] },
    });
  } else {
    booking = await Booking.findOne({
      student: studentId,
      listing: listingId,
      status: { $in: ['paid', 'completed'] },
    }).sort({ createdAt: -1 });
  }

  if (!booking) {
    return next(
      new ApiError(
        403,
        'Review rejected: Only tenants with a completed booking or verified stay can submit a review on RentEasy.'
      )
    );
  }

  // 3. Ensure no duplicate review for this booking
  const duplicate = await Review.findOne({ booking: booking._id });
  if (duplicate) {
    return next(new ApiError(400, 'A review has already been submitted for this booking reservation.'));
  }

  // 4. Create Review
  const review = await Review.create({
    user: studentId,
    listing: listingId,
    booking: booking._id,
    rating: Number(rating),
    comment: comment.trim(),
    photos: Array.isArray(photos) ? photos : [],
    ratingBreakdown: {
      cleanliness: ratingBreakdown.cleanliness ? Number(ratingBreakdown.cleanliness) : Number(rating),
      food: ratingBreakdown.food ? Number(ratingBreakdown.food) : undefined,
      safety: ratingBreakdown.safety ? Number(ratingBreakdown.safety) : Number(rating),
      amenities: ratingBreakdown.amenities ? Number(ratingBreakdown.amenities) : Number(rating),
    },
  });

  // 5. Recalculate average rating on listing
  await Review.calculateAverageRating(listingId);

  const populatedReview = await Review.findById(review._id).populate(
    'user',
    'name avatar role college'
  );

  return ApiResponse.created(
    res,
    { review: populatedReview },
    'Stay review submitted successfully and average rating updated.'
  );
});

/**
 * @desc    Provider replies to a review on their listing
 * @route   POST /api/v1/reviews/:id/reply
 * @access  Private (Provider or Admin)
 */
const replyToReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { message } = req.body;

  if (!message || !message.trim()) {
    return next(new ApiError(400, 'Reply message cannot be empty.'));
  }

  const review = await Review.findById(id).populate('listing', 'provider');
  if (!review) {
    return next(new ApiError(404, 'Review not found.'));
  }

  // Authorization: Must be property provider or admin
  const isOwner = review.listing?.provider?.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized: Only the property owner can reply to this review.'));
  }

  review.ownerReply = {
    message: message.trim(),
    repliedAt: new Date(),
  };

  await review.save();

  return ApiResponse.success(res, { review }, 'Host response published successfully.');
});

/**
 * @desc    Vote review as helpful
 * @route   POST /api/v1/reviews/:id/vote-helpful
 * @access  Private
 */
const voteHelpful = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const userId = req.user.id;

  const review = await Review.findById(id);
  if (!review) {
    return next(new ApiError(404, 'Review not found.'));
  }

  const alreadyVoted = review.helpfulVotes.some((uid) => uid.toString() === userId);

  if (alreadyVoted) {
    // Toggle off
    review.helpfulVotes = review.helpfulVotes.filter((uid) => uid.toString() !== userId);
    review.helpfulCount = Math.max(0, review.helpfulCount - 1);
  } else {
    // Toggle on
    review.helpfulVotes.push(userId);
    review.helpfulCount += 1;
  }

  await review.save();

  return ApiResponse.success(
    res,
    {
      helpfulCount: review.helpfulCount,
      hasVoted: !alreadyVoted,
    },
    alreadyVoted ? 'Helpful vote removed' : 'Marked review as helpful'
  );
});

/**
 * @desc    Report a review for abuse/moderation
 * @route   POST /api/v1/reviews/:id/report
 * @access  Private
 */
const reportReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { reason = 'Reported by student' } = req.body;

  const review = await Review.findById(id);
  if (!review) {
    return next(new ApiError(404, 'Review not found.'));
  }

  review.reportedCount += 1;

  // Auto-hide if reported 3 or more times until admin reviews
  if (review.reportedCount >= 3) {
    review.isHidden = true;
    await review.save();
    // Recalculate average rating excluding hidden review
    await Review.calculateAverageRating(review.listing);
  } else {
    await review.save();
  }

  return ApiResponse.success(
    res,
    {
      reportedCount: review.reportedCount,
      isHidden: review.isHidden,
    },
    'Review flagged for moderation. Our safety team will review it.'
  );
});

/**
 * @desc    Delete a review (Author or Admin)
 * @route   DELETE /api/v1/reviews/:id
 * @access  Private (Author or Admin)
 */
const deleteReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const review = await Review.findById(id);
  if (!review) {
    return next(new ApiError(404, 'Review not found.'));
  }

  const isAuthor = review.user.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isAuthor && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized to delete this review.'));
  }

  const listingId = review.listing;
  await Review.findByIdAndDelete(id);

  // Recalculate average rating
  await Review.calculateAverageRating(listingId);

  return ApiResponse.success(res, null, 'Review deleted and listing rating recalculated.');
});

/**
 * @desc    Get all reviews authored by the authenticated student
 * @route   GET /api/v1/reviews/my-reviews
 * @access  Private (Student)
 */
const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .populate('listing', 'title category area address price priceUnit images avgRating verificationStatus')
    .populate('booking', 'bookingCode status checkInDate');

  return ApiResponse.success(res, { reviews }, 'My reviews retrieved successfully.');
});

module.exports = {
  getReviewsForListing,
  getMyReviews,
  checkReviewEligibility,
  createReview,
  replyToReview,
  voteHelpful,
  reportReview,
  deleteReview,
};
