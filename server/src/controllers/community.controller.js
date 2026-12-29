const mongoose = require('mongoose');
const CommunityPost = require('../models/CommunityPost');
const Listing = require('../models/Listing');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');

const ALLOWED_CATEGORIES = ['tips', 'recommendations', 'questions'];
const AUTO_HIDE_REPORT_THRESHOLD = 5;

const escapeRegex = (val = '') => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Populate helper for community post documents.
 */
const populatePost = (query) =>
  query
    .populate('author', 'name avatar role college isAmbassador')
    .populate('comments.author', 'name avatar role isAmbassador')
    .populate(
      'recommendedListing',
      'title category area price priceUnit images verificationStatus avgRating availableUnits'
    );

/**
 * @desc    Get community posts with category, area, college, search, and sort filters
 * @route   GET /api/v1/community
 * @access  Public
 */
const getPosts = asyncHandler(async (req, res) => {
  const {
    category,
    area,
    college,
    q,
    recommendedOnly,
    sort = 'latest',
    page = 1,
    limit = 15,
  } = req.query;

  const filter = { isHidden: { $ne: true } };

  if (category && ALLOWED_CATEGORIES.includes(category)) {
    filter.category = category;
  }

  if (area && area !== 'all') {
    filter.area = new RegExp(`^${escapeRegex(area.trim())}$`, 'i');
  }

  if (college && college !== 'all') {
    filter.college = new RegExp(escapeRegex(college.trim()), 'i');
  }

  if (recommendedOnly === 'true') {
    filter.recommendedListing = { $ne: null };
  }

  if (q && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [
      { title: rx },
      { content: rx },
      { tags: { $in: [rx] } },
      { area: rx },
      { college: rx },
    ];
  }

  let sortObj = { isPinned: -1, createdAt: -1 };
  if (sort === 'popular') sortObj = { isPinned: -1, likeCount: -1, createdAt: -1 };
  if (sort === 'most_commented') sortObj = { isPinned: -1, commentCount: -1, createdAt: -1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [posts, total, distinctAreas, distinctColleges] = await Promise.all([
    populatePost(
      CommunityPost.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .select('-reports')
    ),
    CommunityPost.countDocuments(filter),
    CommunityPost.distinct('area', { isHidden: { $ne: true } }),
    CommunityPost.distinct('college', { isHidden: { $ne: true } }),
  ]);

  const currentUserId = req.user ? req.user._id.toString() : null;

  const formatted = posts.map((post) => {
    const obj = post.toObject();
    obj.isLiked = currentUserId
      ? (obj.likes || []).some((id) => id.toString() === currentUserId)
      : false;
    delete obj.likes;
    return obj;
  });

  return ApiResponse.success(
    res,
    {
      posts: formatted,
      facets: {
        areas: distinctAreas.filter(Boolean).sort(),
        colleges: distinctColleges.filter(Boolean).sort(),
      },
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum) || 1,
      },
    },
    'Community posts retrieved successfully.'
  );
});

/**
 * @desc    Create a new community post (login required)
 * @route   POST /api/v1/community
 * @access  Private
 */
const createPost = asyncHandler(async (req, res, next) => {
  const {
    title,
    content,
    category = 'tips',
    area = 'Alandi',
    college,
    tags = [],
    recommendedListing = null,
  } = req.body;

  if (!title || title.trim().length < 5) {
    return next(new ApiError(400, 'Post title must be at least 5 characters long.'));
  }
  if (!content || content.trim().length < 15) {
    return next(new ApiError(400, 'Post content must be at least 15 characters long.'));
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return next(new ApiError(400, 'Category must be tips, recommendations, or questions.'));
  }

  let validListingId = null;
  if (recommendedListing) {
    if (!mongoose.Types.ObjectId.isValid(recommendedListing)) {
      return next(new ApiError(400, 'Invalid recommended listing ID.'));
    }
    const listingExists = await Listing.findById(recommendedListing).select('_id status');
    if (!listingExists || listingExists.status !== 'active') {
      return next(new ApiError(404, 'Recommended listing not found or inactive.'));
    }
    validListingId = listingExists._id;
  }

  const normalizedTags = (Array.isArray(tags) ? tags : String(tags).split(','))
    .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
    .filter(Boolean)
    .slice(0, 8);

  if (validListingId && !normalizedTags.includes('recommend-a-provider')) {
    normalizedTags.push('recommend-a-provider');
  }

  const created = await CommunityPost.create({
    author: req.user._id,
    title: title.trim(),
    content: content.trim(),
    category,
    area: area.trim() || 'Alandi',
    college: (college || req.user.college || 'MITAOE, Alandi').trim(),
    tags: normalizedTags.length > 0 ? normalizedTags : [category, 'alandi'],
    recommendedListing: validListingId,
  });

  const populated = await populatePost(CommunityPost.findById(created._id).select('-reports'));
  const obj = populated.toObject();
  obj.isLiked = false;
  delete obj.likes;

  return ApiResponse.created(res, { post: obj }, 'Community post published successfully.');
});

/**
 * @desc    Toggle like on a community post
 * @route   POST /api/v1/community/:id/like
 * @access  Private
 */
const toggleLike = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid post ID.'));
  }

  const post = await CommunityPost.findById(id);
  if (!post || post.isHidden) {
    return next(new ApiError(404, 'Community post not found.'));
  }

  const userIdStr = req.user._id.toString();
  const alreadyLiked = post.likes.some((uid) => uid.toString() === userIdStr);

  if (alreadyLiked) {
    post.likes = post.likes.filter((uid) => uid.toString() !== userIdStr);
  } else {
    post.likes.push(req.user._id);
  }
  post.likeCount = post.likes.length;
  await post.save();

  return ApiResponse.success(
    res,
    { postId: post._id, isLiked: !alreadyLiked, likeCount: post.likeCount },
    !alreadyLiked ? 'Post liked.' : 'Like removed.'
  );
});

/**
 * @desc    Add a comment to a community post
 * @route   POST /api/v1/community/:id/comments
 * @access  Private
 */
const addComment = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { text } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid post ID.'));
  }
  if (!text || text.trim().length < 2) {
    return next(new ApiError(400, 'Comment must be at least 2 characters long.'));
  }

  const post = await CommunityPost.findById(id);
  if (!post || post.isHidden) {
    return next(new ApiError(404, 'Community post not found.'));
  }

  post.comments.push({
    author: req.user._id,
    text: text.trim().slice(0, 800),
    createdAt: new Date(),
  });
  post.commentCount = post.comments.length;
  await post.save();

  const updated = await populatePost(CommunityPost.findById(id).select('comments commentCount'));

  return ApiResponse.created(
    res,
    {
      postId: id,
      comments: updated.comments,
      commentCount: updated.commentCount,
    },
    'Comment added.'
  );
});

/**
 * @desc    Report an abusive or spam community post
 * @route   POST /api/v1/community/:id/report
 * @access  Private
 */
const reportPost = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { reason } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid post ID.'));
  }
  if (!reason || reason.trim().length < 5) {
    return next(new ApiError(400, 'Please provide a brief reason (min 5 characters).'));
  }

  const post = await CommunityPost.findById(id);
  if (!post) {
    return next(new ApiError(404, 'Community post not found.'));
  }

  const alreadyReported = (post.reports || []).some(
    (r) => r.user.toString() === req.user._id.toString()
  );
  if (alreadyReported) {
    return next(new ApiError(409, 'You have already reported this post.'));
  }

  post.reports.push({
    user: req.user._id,
    reason: reason.trim().slice(0, 300),
    createdAt: new Date(),
  });
  post.reportedCount = post.reports.length;
  if (post.reportedCount >= AUTO_HIDE_REPORT_THRESHOLD) {
    post.isHidden = true;
  }
  await post.save();

  return ApiResponse.success(
    res,
    { postId: post._id, reportedCount: post.reportedCount, isHidden: post.isHidden },
    'Thank you for reporting. Our moderation team will review this post.'
  );
});

/**
 * @desc    Delete a community post (author or admin)
 * @route   DELETE /api/v1/community/:id
 * @access  Private
 */
const deletePost = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid post ID.'));
  }

  const post = await CommunityPost.findById(id);
  if (!post) {
    return next(new ApiError(404, 'Community post not found.'));
  }

  const isOwner = post.author.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new ApiError(403, 'You are not authorized to delete this post.'));
  }

  await post.deleteOne();
  return ApiResponse.success(res, { postId: id }, 'Post deleted successfully.');
});

module.exports = {
  getPosts,
  createPost,
  toggleLike,
  addComment,
  reportPost,
  deletePost,
};
