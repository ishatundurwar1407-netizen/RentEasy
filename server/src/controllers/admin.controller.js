const mongoose = require('mongoose');
const {
  User,
  Listing,
  Booking,
  Review,
  Subscription,
  SubscriptionPlan,
  SupportTicket,
  Feedback,
  ActivityLog,
  AuditLog,
  PlatformSetting,
} = require('../models');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../middleware/asyncHandler');
const notify = require('../utils/notify');
const { ensureDefaultPlans } = require('../services/subscription.service');
const { logAdminAction } = require('../services/audit.service');

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Parses date range filters (`7d`, `30d`, `90d`, `12m`, `all`, or custom `startDate`/`endDate`).
 * @param {Object} query - Request query object
 * @returns {{ start: Date|null, end: Date, rangeKey: string }}
 */
const parseDateRange = (query = {}) => {
  const { range = '30d', startDate, endDate } = query;
  const end = endDate ? new Date(endDate) : new Date();
  if (endDate && !Number.isNaN(end.getTime())) {
    end.setHours(23, 59, 59, 999);
  }

  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      start.setHours(0, 0, 0, 0);
      return { start, end: Number.isNaN(end.getTime()) ? new Date() : end, rangeKey: 'custom' };
    }
  }

  const now = new Date();
  const daysMap = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 };
  if (range === 'all') {
    return { start: null, end: now, rangeKey: 'all' };
  }
  const days = daysMap[range] || 30;
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return { start, end: now, rangeKey: daysMap[range] ? range : '30d' };
};

/**
 * Builds a MongoDB `createdAt` filter object from start/end dates.
 */
const buildDateMatch = (start, end) => {
  if (!start) return {};
  return { createdAt: { $gte: start, $lte: end } };
};

/**
 * Safely escapes a value for RFC-4180 CSV and mitigates formula injection.
 * @param {*} value
 * @returns {string}
 */
const escapeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  let str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  // Mitigate CSV formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    str = `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Converts row objects to a UTF-8 CSV string.
 * @param {string[]} headers
 * @param {Array<Array<*>>} rows
 * @returns {string}
 */
const buildCsv = (headers, rows) => {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return lines.join('\r\n');
};

/**
 * Formats a YYYY-MM key and short label for a Date.
 */
const getMonthKey = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = d.getMonth();
  return {
    key: `${year}-${String(month + 1).padStart(2, '0')}`,
    label: `${MONTH_LABELS[month]} ${String(year).slice(-2)}`,
  };
};

/**
 * Builds an array of the last N month buckets initialized with zeroed counters.
 */
const buildMonthBuckets = (monthsCount = 6) => {
  const buckets = [];
  const now = new Date();
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const { key, label } = getMonthKey(d);
    buckets.push({
      key,
      month: label,
      commissionRevenue: 0,
      subscriptionRevenue: 0,
      totalRevenue: 0,
      totalBookings: 0,
      successfulBookings: 0,
    });
  }
  return buckets;
};

/**
 * @desc    Admin Overview KPIs, revenue & booking analytics, CAC calculation, and chart series
 * @route   GET /api/v1/admin/overview
 * @access  Private (Admin)
 */
const getOverview = asyncHandler(async (req, res) => {
  const { start, end, rangeKey } = parseDateRange(req.query);
  const dateMatch = buildDateMatch(start, end);
  const settings = await PlatformSetting.getSettings();

  const [
    totalUsers,
    activeUsersCount,
    newUsersInRange,
    studentCount,
    providerCount,
    blockedUsersCount,
    totalListings,
    verifiedListings,
    pendingListings,
    infoRequestedListings,
    rejectedListings,
    categoryCounts,
    bookingsInRange,
    allSuccessfulBookings,
    subsInRange,
    activeSubs,
    viewActivityUsers,
    openTicketsCount,
    reportedReviewsCount,
    bookingRepeatAgg,
    feedbackAgg,
    sixMonthBookings,
    sixMonthSubs,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ isBlocked: false }),
    User.countDocuments(dateMatch),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'provider' }),
    User.countDocuments({ isBlocked: true }),
    Listing.countDocuments({ status: { $ne: 'archived' } }),
    Listing.countDocuments({ verificationStatus: 'verified', status: { $ne: 'archived' } }),
    Listing.countDocuments({ verificationStatus: 'pending', status: { $ne: 'archived' } }),
    Listing.countDocuments({ verificationStatus: 'info_requested', status: { $ne: 'archived' } }),
    Listing.countDocuments({ verificationStatus: 'rejected', status: { $ne: 'archived' } }),
    Listing.aggregate([
      { $match: { status: { $ne: 'archived' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Booking.find(dateMatch).select('student status commissionAmount tokenAmount createdAt'),
    Booking.find({ status: { $in: ['paid', 'completed'] } }).select('student commissionAmount tokenAmount createdAt'),
    Subscription.find({ ...dateMatch, amountPaid: { $gt: 0 } }).select('amountPaid tier createdAt'),
    Subscription.countDocuments({ status: 'active', endDate: { $gt: new Date() }, amountPaid: { $gt: 0 } }),
    ActivityLog.distinct('user', { ...dateMatch, user: { $ne: null } }),
    SupportTicket.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
    Review.countDocuments({ reportedCount: { $gt: 0 }, isHidden: false }),
    Booking.aggregate([
      { $match: { status: { $in: ['paid', 'completed'] } } },
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]),
    Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgScore: { $avg: '$score' },
          total: { $sum: 1 },
          matchedCount: { $sum: { $cond: ['$photosMatchedReality', 1, 0] } },
        },
      },
    ]),
    Booking.find({
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) },
    }).select('status commissionAmount createdAt'),
    Subscription.find({
      createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) },
      amountPaid: { $gt: 0 },
    }).select('amountPaid createdAt'),
  ]);

  const totalBookings = bookingsInRange.length;
  const successfulBookingsList = bookingsInRange.filter((b) =>
    ['paid', 'completed'].includes(b.status)
  );
  const successfulBookings = successfulBookingsList.length;

  const commissionRevenue = successfulBookingsList.reduce(
    (sum, b) => sum + (Number(b.commissionAmount) || 0),
    0
  );
  const gmv = successfulBookingsList.reduce(
    (sum, b) => sum + (Number(b.tokenAmount) || 0),
    0
  );
  const subscriptionRevenue = subsInRange.reduce(
    (sum, s) => sum + (Number(s.amountPaid) || 0),
    0
  );

  // Current calendar month commission revenue
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthlyCommissionRevenue = allSuccessfulBookings
    .filter((b) => new Date(b.createdAt) >= monthStart)
    .reduce((sum, b) => sum + (Number(b.commissionAmount) || 0), 0);

  // Conversion rate: successful bookings / total bookings (or booking intents)
  const conversionRate =
    totalBookings > 0 ? Math.round((successfulBookings / totalBookings) * 1000) / 10 : 0;

  // Retention rate: users with >= 2 successful bookings OR returning activity / engaged users
  const totalBookers = bookingRepeatAgg.length;
  const repeatBookers = bookingRepeatAgg.filter((r) => r.count >= 2).length;
  const retentionRate =
    totalBookers > 0
      ? Math.round((repeatBookers / totalBookers) * 1000) / 10
      : 0;

  // CAC calculations (live query override or persisted marketing spend)
  const querySpend = req.query.cac !== undefined && req.query.cac !== '' ? Number(req.query.cac) : null;
  const marketingSpend =
    querySpend !== null && Number.isFinite(querySpend) && querySpend >= 0
      ? querySpend
      : Number(settings.cacAmount) || 0;

  const acquisitionDenominator = newUsersInRange > 0 ? newUsersInRange : activeUsersCount;
  const cacPerUser =
    acquisitionDenominator > 0 ? Math.round((marketingSpend / acquisitionDenominator) * 100) / 100 : 0;
  const cacPerBooking =
    successfulBookings > 0 ? Math.round((marketingSpend / successfulBookings) * 100) / 100 : 0;
  const totalRevenue = commissionRevenue + subscriptionRevenue;
  const arpu = activeUsersCount > 0 ? Math.round((totalRevenue / activeUsersCount) * 100) / 100 : 0;
  const ltvToCac = cacPerUser > 0 ? Math.round((arpu / cacPerUser) * 100) / 100 : null;

  // Monthly time series (last 6 months)
  const monthsCount = rangeKey === '12m' ? 12 : 6;
  const monthBuckets = buildMonthBuckets(monthsCount);
  const bucketMap = new Map(monthBuckets.map((b) => [b.key, b]));

  for (const b of sixMonthBookings) {
    const { key } = getMonthKey(b.createdAt);
    const bucket = bucketMap.get(key);
    if (!bucket) continue;
    bucket.totalBookings += 1;
    if (['paid', 'completed'].includes(b.status)) {
      bucket.successfulBookings += 1;
      bucket.commissionRevenue += Number(b.commissionAmount) || 0;
    }
  }

  for (const s of sixMonthSubs) {
    const { key } = getMonthKey(s.createdAt);
    const bucket = bucketMap.get(key);
    if (!bucket) continue;
    bucket.subscriptionRevenue += Number(s.amountPaid) || 0;
  }

  monthBuckets.forEach((b) => {
    b.totalRevenue = b.commissionRevenue + b.subscriptionRevenue;
  });

  const csStats = feedbackAgg[0] || { avgScore: 0, total: 0, matchedCount: 0 };

  return ApiResponse.success(
    res,
    {
      range: rangeKey,
      startDate: start ? start.toISOString() : null,
      endDate: end.toISOString(),
      kpis: {
        totalUsers,
        activeUsers: activeUsersCount,
        engagedUsers: viewActivityUsers.length,
        newUsers: newUsersInRange,
        studentCount,
        providerCount,
        blockedUsers: blockedUsersCount,
        totalListings,
        verifiedListings,
        pendingListings,
        infoRequestedListings,
        rejectedListings,
        totalBookings,
        successfulBookings,
        conversionRate,
        retentionRate,
        repeatBookers,
        totalBookers,
        commissionRevenue,
        monthlyCommissionRevenue,
        subscriptionRevenue,
        totalRevenue,
        gmv,
        activeSubscriptions: activeSubs,
        openTicketsCount,
        reportedReviewsCount,
        avgCsat: csStats.total > 0 ? Math.round(csStats.avgScore * 10) / 10 : 0,
        commissionRate: settings.commissionAmount,
      },
      cac: {
        marketingSpend,
        defaultMarketingSpend: Number(settings.cacAmount) || 0,
        newUsersInRange,
        successfulBookingsInRange: successfulBookings,
        cacPerUser,
        cacPerBooking,
        arpu,
        ltvToCac,
      },
      charts: {
        monthlySeries: monthBuckets,
        categoryBreakdown: categoryCounts.map((c) => ({
          name: c._id ? c._id.toUpperCase() : 'OTHER',
          value: c.count,
        })),
        verificationBreakdown: [
          { name: 'Verified', value: verifiedListings, color: '#16A34A' },
          { name: 'Pending', value: pendingListings, color: '#F59E0B' },
          { name: 'Info Requested', value: infoRequestedListings, color: '#1D4ED8' },
          { name: 'Rejected', value: rejectedListings, color: '#C00000' },
        ],
      },
    },
    'Admin overview metrics retrieved successfully.'
  );
});

/**
 * @desc    Get listings verification queue
 * @route   GET /api/v1/admin/verification-queue
 * @access  Private (Admin)
 */
const getVerificationQueue = asyncHandler(async (req, res) => {
  const { status = 'pending', search = '' } = req.query;
  const query = { status: { $ne: 'archived' } };

  if (status && status !== 'all') {
    query.verificationStatus = status;
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ title: regex }, { area: regex }, { address: regex }, { category: regex }];
  }

  const [listings, pendingCount, infoRequestedCount, verifiedCount, rejectedCount] =
    await Promise.all([
      Listing.find(query)
        .sort({ createdAt: -1 })
        .populate('provider', 'name email phone avatar providerDetails isVerified')
        .populate('verifiedBy', 'name email'),
      Listing.countDocuments({ verificationStatus: 'pending', status: { $ne: 'archived' } }),
      Listing.countDocuments({ verificationStatus: 'info_requested', status: { $ne: 'archived' } }),
      Listing.countDocuments({ verificationStatus: 'verified', status: { $ne: 'archived' } }),
      Listing.countDocuments({ verificationStatus: 'rejected', status: { $ne: 'archived' } }),
    ]);

  return ApiResponse.success(
    res,
    {
      listings,
      counts: {
        pending: pendingCount,
        info_requested: infoRequestedCount,
        verified: verifiedCount,
        rejected: rejectedCount,
        all: pendingCount + infoRequestedCount + verifiedCount + rejectedCount,
      },
    },
    'Verification queue retrieved successfully.'
  );
});

/**
 * @desc    Approve, reject, or request more info for a listing
 * @route   PATCH /api/v1/admin/listings/:id/verify
 * @access  Private (Admin)
 */
const verifyListing = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { action, reason = '', notes = '', auditChecklist = {} } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid listing ID.'));
  }

  if (!['approve', 'reject', 'request_info'].includes(action)) {
    return next(new ApiError(400, 'Action must be approve, reject, or request_info.'));
  }

  const listing = await Listing.findById(id).populate('provider', 'name email');
  if (!listing) {
    return next(new ApiError(404, 'Listing not found.'));
  }

  const previousStatus = listing.verificationStatus;
  const trimmedReason = String(reason || notes || '').trim();

  if (action === 'reject' && !trimmedReason) {
    return next(new ApiError(400, 'A rejection reason is required.'));
  }

  if (action === 'request_info' && !trimmedReason) {
    return next(new ApiError(400, 'Please specify what additional information is required.'));
  }

  // Merge audit checklist flags if provided
  if (auditChecklist && typeof auditChecklist === 'object') {
    listing.verificationAudit = {
      ...listing.verificationAudit,
      documentsVerified: Boolean(
        auditChecklist.documentsVerified ?? listing.verificationAudit?.documentsVerified
      ),
      physicalVisited: Boolean(
        auditChecklist.physicalVisited ?? listing.verificationAudit?.physicalVisited
      ),
      hygieneChecked: Boolean(
        auditChecklist.hygieneChecked ?? listing.verificationAudit?.hygieneChecked
      ),
      wifiTested: Boolean(auditChecklist.wifiTested ?? listing.verificationAudit?.wifiTested),
      inspectorName: req.user.name,
      inspectionDate: new Date(),
      notes: trimmedReason || listing.verificationAudit?.notes || '',
    };
  }

  let notifType = 'listing_verified';
  let notifTitle = '';
  let notifMessage = '';
  let auditAction = '';

  if (action === 'approve') {
    listing.verificationStatus = 'verified';
    listing.verifiedBy = req.user._id;
    listing.verifiedAt = new Date();
    listing.rejectionReason = '';
    listing.infoRequestNote = '';

    // Also mark provider KYC verified if documents exist
    if (listing.provider?._id) {
      await User.findByIdAndUpdate(listing.provider._id, {
        $set: {
          'providerDetails.verificationStatus': 'verified',
          'providerDetails.verificationVerifiedAt': new Date(),
          'providerDetails.verificationRejectionReason': '',
          isVerified: true,
        },
      });
    }

    notifType = 'listing_verified';
    notifTitle = 'Listing Verified!';
    notifMessage = `Congratulations! Your listing "${listing.title}" passed review and now displays the RentEasy Verified badge.`;
    auditAction = 'listing_approved';
  } else if (action === 'reject') {
    listing.verificationStatus = 'rejected';
    listing.rejectionReason = trimmedReason;
    listing.infoRequestNote = '';
    listing.verifiedBy = req.user._id;
    listing.verifiedAt = new Date();

    notifType = 'listing_rejected';
    notifTitle = 'Listing Verification Rejected';
    notifMessage = `Your listing "${listing.title}" was rejected during verification. Reason: ${trimmedReason}`;
    auditAction = 'listing_rejected';
  } else {
    listing.verificationStatus = 'info_requested';
    listing.infoRequestNote = trimmedReason;

    notifType = 'listing_info_requested';
    notifTitle = 'More Information Requested';
    notifMessage = `Admin requested additional details/documents for "${listing.title}": ${trimmedReason}`;
    auditAction = 'listing_info_requested';
  }

  await listing.save();

  const io = req.app.get('io');
  if (listing.provider?._id) {
    await notify({
      recipientId: listing.provider._id,
      senderId: req.user._id,
      type: notifType,
      title: notifTitle,
      message: notifMessage,
      link: '/provider?tab=verification',
      io,
    });
  }

  await logAdminAction({
    req,
    action: auditAction,
    targetType: 'listing',
    targetId: listing._id,
    targetLabel: listing.title,
    details: {
      previousStatus,
      newStatus: listing.verificationStatus,
      reason: trimmedReason,
      providerEmail: listing.provider?.email || '',
    },
  });

  return ApiResponse.success(
    res,
    { listing },
    `Listing ${action === 'approve' ? 'approved and verified' : action === 'reject' ? 'rejected' : 'flagged for more info'}.`
  );
});

/**
 * @desc    Get reviews for moderation (reported, hidden, or all)
 * @route   GET /api/v1/admin/reviews
 * @access  Private (Admin)
 */
const getModerationReviews = asyncHandler(async (req, res) => {
  const { filter = 'reported', search = '' } = req.query;
  const query = {};

  if (filter === 'reported') {
    query.$or = [{ reportedCount: { $gt: 0 } }, { isHidden: true }];
  } else if (filter === 'hidden') {
    query.isHidden = true;
  }

  const [reviews, reportedCount, hiddenCount, totalCount] = await Promise.all([
    Review.find(query)
      .sort({ reportedCount: -1, createdAt: -1 })
      .populate('user', 'name email avatar role')
      .populate('listing', 'title area category avgRating'),
    Review.countDocuments({ reportedCount: { $gt: 0 } }),
    Review.countDocuments({ isHidden: true }),
    Review.countDocuments({}),
  ]);

  const trimmed = search.trim().toLowerCase();
  const filtered = trimmed
    ? reviews.filter(
        (r) =>
          (r.comment || '').toLowerCase().includes(trimmed) ||
          (r.user?.name || '').toLowerCase().includes(trimmed) ||
          (r.listing?.title || '').toLowerCase().includes(trimmed)
      )
    : reviews;

  return ApiResponse.success(
    res,
    {
      reviews: filtered,
      counts: {
        reported: reportedCount,
        hidden: hiddenCount,
        all: totalCount,
      },
    },
    'Moderation reviews retrieved successfully.'
  );
});

/**
 * @desc    Hide or restore a review
 * @route   PATCH /api/v1/admin/reviews/:id/moderate
 * @access  Private (Admin)
 */
const moderateReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { action, reason = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid review ID.'));
  }

  if (!['hide', 'restore'].includes(action)) {
    return next(new ApiError(400, 'Action must be hide or restore.'));
  }

  const review = await Review.findById(id)
    .populate('user', 'name email')
    .populate('listing', 'title');

  if (!review) {
    return next(new ApiError(404, 'Review not found.'));
  }

  const wasHidden = review.isHidden;
  review.isHidden = action === 'hide';
  await review.save();

  // Recalculate listing average rating cleanly
  await Review.calculateAverageRating(review.listing?._id || review.listing);

  await logAdminAction({
    req,
    action: action === 'hide' ? 'review_hidden' : 'review_restored',
    targetType: 'review',
    targetId: review._id,
    targetLabel: `${review.listing?.title || 'Listing'} — ${review.user?.name || 'User'}`,
    details: {
      wasHidden,
      isHidden: review.isHidden,
      reportedCount: review.reportedCount,
      reason: String(reason || '').trim(),
    },
  });

  return ApiResponse.success(
    res,
    { review },
    action === 'hide'
      ? 'Review hidden from public listings.'
      : 'Review restored and visible again.'
  );
});

/**
 * @desc    List users with filters and counts
 * @route   GET /api/v1/admin/users
 * @access  Private (Admin)
 */
const getUsers = asyncHandler(async (req, res) => {
  const { role = 'all', status = 'all', search = '', page = 1, limit = 50 } = req.query;
  const query = {};

  if (role && role !== 'all' && ['student', 'provider', 'admin'].includes(role)) {
    query.role = role;
  }

  if (status === 'blocked') {
    query.isBlocked = true;
  } else if (status === 'active') {
    query.isBlocked = false;
  }

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ name: regex }, { email: regex }, { phone: regex }, { college: regex }];
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const skip = (parsedPage - 1) * parsedLimit;

  const [users, total, studentCount, providerCount, adminCount, blockedCount] =
    await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .select('-passwordHash -resetPasswordToken -resetPasswordExpire'),
      User.countDocuments(query),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'provider' }),
      User.countDocuments({ role: 'admin' }),
      User.countDocuments({ isBlocked: true }),
    ]);

  // Attach listing and booking counts
  const userIds = users.map((u) => u._id);
  const [listingCounts, bookingCounts] = await Promise.all([
    Listing.aggregate([
      { $match: { provider: { $in: userIds } } },
      { $group: { _id: '$provider', count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: { student: { $in: userIds } } },
      { $group: { _id: '$student', count: { $sum: 1 } } },
    ]),
  ]);

  const listingMap = new Map(listingCounts.map((l) => [String(l._id), l.count]));
  const bookingMap = new Map(bookingCounts.map((b) => [String(b._id), b.count]));

  const enrichedUsers = users.map((u) => ({
    ...u.toJSON(),
    listingsCount: listingMap.get(String(u._id)) || 0,
    bookingsCount: bookingMap.get(String(u._id)) || 0,
  }));

  return ApiResponse.success(
    res,
    {
      users: enrichedUsers,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(total / parsedLimit) || 1,
      },
      summary: {
        total: studentCount + providerCount + adminCount,
        students: studentCount,
        providers: providerCount,
        admins: adminCount,
        blocked: blockedCount,
      },
    },
    'Users retrieved successfully.'
  );
});

/**
 * @desc    Block or unblock a user
 * @route   PATCH /api/v1/admin/users/:id/block
 * @access  Private (Admin)
 */
const toggleBlockUser = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { isBlocked, reason = '' } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid user ID.'));
  }

  if (String(id) === String(req.user._id)) {
    return next(new ApiError(400, 'You cannot block your own admin account.'));
  }

  if (typeof isBlocked !== 'boolean') {
    return next(new ApiError(400, 'isBlocked boolean is required.'));
  }

  const user = await User.findById(id);
  if (!user) {
    return next(new ApiError(404, 'User not found.'));
  }

  const previousBlocked = user.isBlocked;
  user.isBlocked = isBlocked;
  await user.save();

  await logAdminAction({
    req,
    action: isBlocked ? 'user_blocked' : 'user_unblocked',
    targetType: 'user',
    targetId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    details: {
      previousBlocked,
      isBlocked,
      reason: String(reason || '').trim(),
    },
  });

  return ApiResponse.success(
    res,
    { user },
    isBlocked ? `User ${user.name} has been blocked.` : `User ${user.name} has been unblocked.`
  );
});

/**
 * @desc    Change a user's role
 * @route   PATCH /api/v1/admin/users/:id/role
 * @access  Private (Admin)
 */
const updateUserRole = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid user ID.'));
  }

  if (!['student', 'provider', 'admin'].includes(role)) {
    return next(new ApiError(400, 'Role must be student, provider, or admin.'));
  }

  if (String(id) === String(req.user._id) && role !== 'admin') {
    return next(new ApiError(400, 'You cannot remove your own admin role.'));
  }

  const user = await User.findById(id);
  if (!user) {
    return next(new ApiError(404, 'User not found.'));
  }

  const previousRole = user.role;
  if (previousRole === role) {
    return ApiResponse.success(res, { user }, 'User role is unchanged.');
  }

  user.role = role;
  await user.save();

  await logAdminAction({
    req,
    action: 'user_role_changed',
    targetType: 'user',
    targetId: user._id,
    targetLabel: `${user.name} (${user.email})`,
    details: { previousRole, newRole: role },
  });

  return ApiResponse.success(
    res,
    { user },
    `User role updated from ${previousRole} to ${role}.`
  );
});

/**
 * @desc    Get platform commission settings and subscription plans
 * @route   GET /api/v1/admin/settings
 * @access  Private (Admin)
 */
const getSettings = asyncHandler(async (req, res) => {
  const [settings, plans] = await Promise.all([
    PlatformSetting.getSettings(),
    ensureDefaultPlans(),
  ]);

  return ApiResponse.success(
    res,
    { settings, plans },
    'Platform settings retrieved successfully.'
  );
});

/**
 * @desc    Update commission amount (INR 20-50), default CAC, and subscription plan prices
 * @route   PUT /api/v1/admin/settings
 * @access  Private (Admin)
 */
const updateSettings = asyncHandler(async (req, res, next) => {
  const { commissionAmount, cacAmount, plans: planUpdates } = req.body;

  const settings = await PlatformSetting.getSettings();
  const changes = {};

  if (commissionAmount !== undefined) {
    const num = Number(commissionAmount);
    if (!Number.isFinite(num) || num < 20 || num > 50) {
      return next(new ApiError(400, 'Commission amount must be between ₹20 and ₹50.'));
    }
    if (settings.commissionAmount !== num) {
      changes.commissionAmount = { from: settings.commissionAmount, to: num };
      settings.commissionAmount = num;
    }
  }

  if (cacAmount !== undefined) {
    const num = Number(cacAmount);
    if (!Number.isFinite(num) || num < 0) {
      return next(new ApiError(400, 'CAC / marketing spend must be a non-negative number.'));
    }
    if (settings.cacAmount !== num) {
      changes.cacAmount = { from: settings.cacAmount, to: num };
      settings.cacAmount = num;
    }
  }

  settings.updatedBy = req.user._id;
  await settings.save();

  await ensureDefaultPlans();
  const planChanges = [];
  if (Array.isArray(planUpdates)) {
    for (const item of planUpdates) {
      if (!item || !['free', 'basic', 'premium'].includes(item.tier)) continue;
      const newPrice = Number(item.price);
      if (!Number.isFinite(newPrice) || newPrice < 0) {
        return next(new ApiError(400, `Invalid price for ${item.tier} plan.`));
      }
      const plan = await SubscriptionPlan.findOne({ tier: item.tier });
      if (plan && plan.price !== newPrice) {
        planChanges.push({ tier: item.tier, from: plan.price, to: newPrice });
        plan.price = newPrice;
        await plan.save();
      }
    }
  }

  if (planChanges.length > 0) {
    changes.plans = planChanges;
  }

  const updatedPlans = await ensureDefaultPlans();

  await logAdminAction({
    req,
    action: 'settings_updated',
    targetType: 'settings',
    targetId: settings._id,
    targetLabel: 'Platform Commission & Plan Pricing',
    details: changes,
  });

  return ApiResponse.success(
    res,
    { settings, plans: updatedPlans },
    'Platform settings updated successfully.'
  );
});

/**
 * @desc    Get support tickets list & status summary
 * @route   GET /api/v1/admin/support
 * @access  Private (Admin)
 */
const getSupportTickets = asyncHandler(async (req, res) => {
  const { status = 'all', priority = 'all', search = '' } = req.query;
  const query = {};

  if (status && status !== 'all') query.status = status;
  if (priority && priority !== 'all') query.priority = priority;

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ ticketId: regex }, { subject: regex }, { message: regex }, { category: regex }];
  }

  const [tickets, open, in_progress, resolved, closed] = await Promise.all([
    SupportTicket.find(query)
      .sort({ createdAt: -1 })
      .populate('user', 'name email role phone')
      .populate('assignedTo', 'name email'),
    SupportTicket.countDocuments({ status: 'open' }),
    SupportTicket.countDocuments({ status: 'in_progress' }),
    SupportTicket.countDocuments({ status: 'resolved' }),
    SupportTicket.countDocuments({ status: 'closed' }),
  ]);

  return ApiResponse.success(
    res,
    {
      tickets,
      counts: {
        open,
        in_progress,
        resolved,
        closed,
        all: open + in_progress + resolved + closed,
      },
    },
    'Support tickets retrieved successfully.'
  );
});

/**
 * @desc    Update support ticket status, priority, or resolution notes
 * @route   PATCH /api/v1/admin/support/:id
 * @access  Private (Admin)
 */
const updateSupportTicket = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, priority, resolutionNotes } = req.body;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new ApiError(400, 'Invalid ticket ID.'));
  }

  const ticket = await SupportTicket.findById(id).populate('user', 'name email');
  if (!ticket) {
    return next(new ApiError(404, 'Support ticket not found.'));
  }

  const prevStatus = ticket.status;
  if (status && ['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
    ticket.status = status;
    if (['resolved', 'closed'].includes(status) && !ticket.resolvedAt) {
      ticket.resolvedAt = new Date();
    }
  }
  if (priority && ['low', 'medium', 'high', 'urgent'].includes(priority)) {
    ticket.priority = priority;
  }
  if (resolutionNotes !== undefined) {
    ticket.resolutionNotes = String(resolutionNotes).trim();
  }
  if (!ticket.assignedTo) {
    ticket.assignedTo = req.user._id;
  }

  await ticket.save();

  if (prevStatus !== ticket.status && ticket.status === 'resolved' && ticket.user?._id) {
    await notify({
      recipientId: ticket.user._id,
      senderId: req.user._id,
      type: 'system_announcement',
      title: `Support Ticket Resolved (${ticket.ticketId})`,
      message: ticket.resolutionNotes || `Your ticket "${ticket.subject}" has been marked resolved.`,
      link: '/dashboard',
      io: req.app.get('io'),
    });
  }

  await logAdminAction({
    req,
    action: 'support_ticket_updated',
    targetType: 'support_ticket',
    targetId: ticket._id,
    targetLabel: `${ticket.ticketId} — ${ticket.subject}`,
    details: {
      previousStatus: prevStatus,
      newStatus: ticket.status,
      priority: ticket.priority,
      resolutionNotes: ticket.resolutionNotes,
    },
  });

  return ApiResponse.success(res, { ticket }, 'Support ticket updated successfully.');
});

/**
 * @desc    Get feedback / CSAT overview and records
 * @route   GET /api/v1/admin/feedback
 * @access  Private (Admin)
 */
const getFeedbackOverview = asyncHandler(async (req, res) => {
  const feedback = await Feedback.find({})
    .sort({ createdAt: -1 })
    .populate('user', 'name email role')
    .populate({
      path: 'booking',
      select: 'bookingCode listing checkInDate',
      populate: { path: 'listing', select: 'title area category' },
    });

  const totalFeedback = feedback.length;
  const distribution = [1, 2, 3, 4, 5].map((score) => ({
    score: `${score}★`,
    count: feedback.filter((f) => f.score === score).length,
  }));

  const avgScore =
    totalFeedback > 0
      ? Math.round((feedback.reduce((sum, f) => sum + (f.score || 0), 0) / totalFeedback) * 10) / 10
      : 0;
  const matchedCount = feedback.filter((f) => f.photosMatchedReality).length;
  const matchedRealityPct =
    totalFeedback > 0 ? Math.round((matchedCount / totalFeedback) * 1000) / 10 : 0;

  return ApiResponse.success(
    res,
    {
      feedback,
      summary: {
        totalFeedback,
        avgScore,
        matchedCount,
        matchedRealityPct,
        distribution,
      },
    },
    'CSAT feedback overview retrieved successfully.'
  );
});

/**
 * @desc    Get paginated admin audit log
 * @route   GET /api/v1/admin/audit-logs
 * @access  Private (Admin)
 */
const getAuditLogs = asyncHandler(async (req, res) => {
  const { action = 'all', targetType = 'all', search = '', page = 1, limit = 50 } = req.query;
  const query = {};

  if (action && action !== 'all') query.action = action;
  if (targetType && targetType !== 'all') query.targetType = targetType;

  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [
      { action: regex },
      { adminName: regex },
      { adminEmail: regex },
      { targetLabel: regex },
      { targetId: regex },
    ];
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(200, Math.max(1, Number(limit) || 50));
  const skip = (parsedPage - 1) * parsedLimit;

  const [logs, total, distinctActions] = await Promise.all([
    AuditLog.find(query).sort({ createdAt: -1 }).skip(skip).limit(parsedLimit),
    AuditLog.countDocuments(query),
    AuditLog.distinct('action'),
  ]);

  return ApiResponse.success(
    res,
    {
      logs,
      actions: distinctActions.sort(),
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        pages: Math.ceil(total / parsedLimit) || 1,
      },
    },
    'Audit logs retrieved successfully.'
  );
});

/**
 * @desc    Export platform report to CSV
 * @route   GET /api/v1/admin/export/:type
 * @access  Private (Admin)
 */
const exportReportCsv = asyncHandler(async (req, res, next) => {
  const { type } = req.params;
  const { start, end } = parseDateRange(req.query);
  const dateMatch = buildDateMatch(start, end);
  let csv = '';
  let filename = `renteasy-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

  if (type === 'bookings' || type === 'overview') {
    const bookings = await Booking.find(dateMatch)
      .sort({ createdAt: -1 })
      .populate('student', 'name email')
      .populate('provider', 'name email')
      .populate('listing', 'title category area price');

    csv = buildCsv(
      [
        'Booking Code',
        'Status',
        'Listing',
        'Category',
        'Student',
        'Student Email',
        'Provider',
        'Check-In Date',
        'Duration',
        'Token Amount (INR)',
        'Commission (INR)',
        'Payment Status',
        'Created At',
      ],
      bookings.map((b) => [
        b.bookingCode,
        b.status,
        b.listing?.title || '',
        b.listing?.category || '',
        b.student?.name || '',
        b.student?.email || '',
        b.provider?.name || '',
        b.checkInDate ? new Date(b.checkInDate).toISOString().slice(0, 10) : '',
        b.duration,
        b.tokenAmount,
        b.commissionAmount,
        b.paymentDetails?.paymentStatus || 'pending',
        b.createdAt ? new Date(b.createdAt).toISOString() : '',
      ])
    );
  } else if (type === 'users') {
    const users = await User.find({}).sort({ createdAt: -1 }).select('-passwordHash');
    csv = buildCsv(
      ['ID', 'Name', 'Email', 'Phone', 'Role', 'Blocked', 'Verified', 'College', 'Created At'],
      users.map((u) => [
        u._id,
        u.name,
        u.email,
        u.phone || '',
        u.role,
        u.isBlocked ? 'Yes' : 'No',
        u.isVerified ? 'Yes' : 'No',
        u.college || '',
        u.createdAt ? new Date(u.createdAt).toISOString() : '',
      ])
    );
  } else if (type === 'listings') {
    const listings = await Listing.find({ status: { $ne: 'archived' } })
      .sort({ createdAt: -1 })
      .populate('provider', 'name email');
    csv = buildCsv(
      [
        'ID',
        'Title',
        'Category',
        'Area',
        'Price (INR)',
        'Verification Status',
        'Status',
        'Total Units',
        'Available Units',
        'Avg Rating',
        'Provider',
        'Created At',
      ],
      listings.map((l) => [
        l._id,
        l.title,
        l.category,
        l.area,
        l.price,
        l.verificationStatus,
        l.status,
        l.totalUnits,
        l.availableUnits,
        l.avgRating,
        l.provider?.name || '',
        l.createdAt ? new Date(l.createdAt).toISOString() : '',
      ])
    );
  } else if (type === 'reviews') {
    const reviews = await Review.find({})
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate('listing', 'title');
    csv = buildCsv(
      ['ID', 'Listing', 'User', 'Rating', 'Comment', 'Reported Count', 'Hidden', 'Created At'],
      reviews.map((r) => [
        r._id,
        r.listing?.title || '',
        r.user?.name || '',
        r.rating,
        r.comment,
        r.reportedCount,
        r.isHidden ? 'Yes' : 'No',
        r.createdAt ? new Date(r.createdAt).toISOString() : '',
      ])
    );
  } else if (type === 'audit-logs') {
    const logs = await AuditLog.find(dateMatch).sort({ createdAt: -1 }).limit(2000);
    csv = buildCsv(
      ['Timestamp', 'Admin', 'Admin Email', 'Action', 'Target Type', 'Target ID', 'Target Label', 'Details', 'IP'],
      logs.map((l) => [
        l.createdAt ? new Date(l.createdAt).toISOString() : '',
        l.adminName,
        l.adminEmail,
        l.action,
        l.targetType,
        l.targetId,
        l.targetLabel,
        JSON.stringify(l.details || {}),
        l.ipAddress || '',
      ])
    );
  } else if (type === 'support') {
    const tickets = await SupportTicket.find({}).sort({ createdAt: -1 }).populate('user', 'name email');
    csv = buildCsv(
      ['Ticket ID', 'Subject', 'Category', 'Priority', 'Status', 'User', 'Email', 'Resolution Notes', 'Created At'],
      tickets.map((t) => [
        t.ticketId,
        t.subject,
        t.category,
        t.priority,
        t.status,
        t.user?.name || '',
        t.user?.email || '',
        t.resolutionNotes || '',
        t.createdAt ? new Date(t.createdAt).toISOString() : '',
      ])
    );
  } else if (type === 'feedback') {
    const items = await Feedback.find({})
      .sort({ createdAt: -1 })
      .populate('user', 'name email')
      .populate('booking', 'bookingCode');
    csv = buildCsv(
      ['ID', 'Booking Code', 'User', 'Score', 'Photos Matched Reality', 'Category', 'Comments', 'Created At'],
      items.map((f) => [
        f._id,
        f.booking?.bookingCode || '',
        f.user?.name || '',
        f.score,
        f.photosMatchedReality ? 'Yes' : 'No',
        f.category,
        f.comments || '',
        f.createdAt ? new Date(f.createdAt).toISOString() : '',
      ])
    );
  } else {
    return next(
      new ApiError(
        400,
        'Unsupported export type. Allowed: overview, bookings, users, listings, reviews, audit-logs, support, feedback.'
      )
    );
  }

  await logAdminAction({
    req,
    action: 'report_exported_csv',
    targetType: 'report',
    targetId: type,
    targetLabel: `Exported ${type} CSV`,
    details: { type, filename },
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csv);
});

module.exports = {
  getOverview,
  getVerificationQueue,
  verifyListing,
  getModerationReviews,
  moderateReview,
  getUsers,
  toggleBlockUser,
  updateUserRole,
  getSettings,
  updateSettings,
  getSupportTickets,
  updateSupportTicket,
  getFeedbackOverview,
  getAuditLogs,
  exportReportCsv,
};
