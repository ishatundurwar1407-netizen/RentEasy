const recommendationService = require('../services/recommendation.service');
const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/apiResponse');

/**
 * @desc    Get personalized hybrid recommendations (with cold-start fallback)
 *          and "Because you viewed..." similar listings section.
 * @route   GET /api/v1/recommendations
 * @access  Public (personalized when authenticated)
 */
const getRecommendations = asyncHandler(async (req, res) => {
  const userId = req.user ? req.user.id : null;
  const limit = req.query.limit ? parseInt(req.query.limit, 10) : 8;
  const category = req.query.category ? String(req.query.category).trim().toLowerCase() : null;

  const result = await recommendationService.getRecommendationsForUser({
    userId,
    limit,
    category,
  });

  return ApiResponse.success(
    res,
    result,
    result.isColdStart
      ? 'Popular listings near MITAOE campus retrieved (cold start).'
      : 'Personalized recommendations retrieved.'
  );
});

/**
 * @desc    Get authenticated user's recently viewed listings from ActivityLog.
 * @route   GET /api/v1/recommendations/recently-viewed
 * @access  Private
 */
const getRecentlyViewed = asyncHandler(async (req, res) => {
  const limit = req.query.limit ? Math.min(20, Math.max(1, parseInt(req.query.limit, 10))) : 8;
  const listings = await recommendationService.getRecentlyViewedListings(req.user.id, limit);

  return ApiResponse.success(res, { listings }, 'Recently viewed listings retrieved.');
});

module.exports = {
  getRecommendations,
  getRecentlyViewed,
};
