const mongoose = require('mongoose');
const {
  Listing,
  Booking,
  Review,
  Conversation,
  User,
} = require('../models');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const { processUploadedDocument, isFirebaseConfigured } = require('../utils/fileUpload');
const { getProviderSubscriptionSummary } = require('../services/subscription.service');

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Builds an array of the last N months (YYYY-MM key and display label).
 * @param {number} count
 * @returns {Array<{key: string, label: string, year: number, month: number}>}
 */
const getLastMonths = (count = 6) => {
  const now = new Date();
  const months = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    months.push({
      key,
      label: `${MONTH_LABELS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      year: d.getFullYear(),
      month: d.getMonth() + 1,
    });
  }
  return months;
};

/**
 * @desc    Provider overview KPI stats (views, inquiries, bookings, earnings, avg rating)
 * @route   GET /api/v1/provider/overview
 * @access  Private (Provider)
 */
const getProviderOverview = asyncHandler(async (req, res) => {
  const providerObjectId = new mongoose.Types.ObjectId(req.user.id);

  const [listings, inquiriesCount, bookingsAgg, subSummary, user] = await Promise.all([
    Listing.find({ provider: providerObjectId, status: { $ne: 'archived' } }).select(
      'title views avgRating reviewCount status verificationStatus availableUnits totalUnits isFeatured price category images createdAt'
    ),
    Conversation.countDocuments({ participants: providerObjectId }),
    Booking.aggregate([
      { $match: { provider: providerObjectId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          grossToken: { $sum: '$tokenAmount' },
          commission: { $sum: '$commissionAmount' },
        },
      },
    ]),
    getProviderSubscriptionSummary(req.user.id),
    User.findById(req.user.id).select('providerDetails isVerified'),
  ]);

  const totalViews = listings.reduce((sum, l) => sum + (Number(l.views) || 0), 0);
  const activeListings = listings.filter((l) => l.status === 'active').length;
  const pausedListings = listings.filter((l) => l.status === 'inactive').length;

  // Weighted average rating across listings with reviews
  let ratingWeightedSum = 0;
  let totalReviews = 0;
  listings.forEach((l) => {
    const rc = Number(l.reviewCount) || 0;
    if (rc > 0) {
      ratingWeightedSum += (Number(l.avgRating) || 0) * rc;
      totalReviews += rc;
    }
  });
  const averageRating =
    totalReviews > 0 ? Math.round((ratingWeightedSum / totalReviews) * 10) / 10 : 0;

  let totalBookings = 0;
  let pendingBookings = 0;
  let confirmedBookings = 0;
  let totalEarnings = 0;

  bookingsAgg.forEach((row) => {
    totalBookings += row.count;
    if (row._id === 'requested') pendingBookings += row.count;
    if (['paid', 'completed'].includes(row._id)) {
      confirmedBookings += row.count;
      totalEarnings += Math.max(0, (row.grossToken || 0) - (row.commission || 0));
    }
  });

  const verificationStatus = user?.providerDetails?.verificationStatus || 'unverified';

  return ApiResponse.success(
    res,
    {
      stats: {
        views: totalViews,
        inquiries: inquiriesCount,
        bookings: totalBookings,
        pendingBookings,
        confirmedBookings,
        earnings: totalEarnings,
        averageRating,
        totalReviews,
        activeListings,
        pausedListings,
        totalListings: listings.length,
      },
      verificationStatus,
      subscription: {
        tier: subSummary.tier,
        planName: subSummary.plan?.name || subSummary.tier,
        activeListingsCount: subSummary.activeListingsCount,
        maxListings: subSummary.maxListings,
        isUnlimited: subSummary.isUnlimited,
      },
      topListings: [...listings]
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 4),
    },
    'Provider overview retrieved successfully.'
  );
});

/**
 * @desc    List all non-archived listings owned by the provider
 * @route   GET /api/v1/provider/listings
 * @access  Private (Provider)
 */
const getProviderListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({
    provider: req.user.id,
    status: { $ne: 'archived' },
  }).sort({ isFeatured: -1, createdAt: -1 });

  const subSummary = await getProviderSubscriptionSummary(req.user.id);

  return ApiResponse.success(
    res,
    {
      listings,
      quota: {
        tier: subSummary.tier,
        planName: subSummary.plan?.name || subSummary.tier,
        activeListingsCount: subSummary.activeListingsCount,
        maxListings: subSummary.maxListings,
        isUnlimited: subSummary.isUnlimited,
        remainingSlots: subSummary.remainingSlots,
        maxBoosts: subSummary.maxBoosts,
        boostedCount: subSummary.boostedCount,
      },
    },
    'Provider listings retrieved successfully.'
  );
});

/**
 * @desc    Toggle featured boost on a provider's listing (Basic: 1 boost, Premium: all featured)
 * @route   PATCH /api/v1/provider/listings/:id/boost
 * @access  Private (Provider)
 */
const toggleListingBoost = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing || listing.status === 'archived') {
    return next(new ApiError(404, 'Listing not found.'));
  }

  if (listing.provider.toString() !== req.user.id) {
    return next(new ApiError(403, 'You are not authorized to boost this listing.'));
  }

  const summary = await getProviderSubscriptionSummary(req.user.id);

  if (summary.tier === 'free') {
    return next(
      new ApiError(
        403,
        'Listing boosts are available on Basic and Premium plans. Upgrade to feature your listing.'
      )
    );
  }

  if (summary.tier === 'premium') {
    listing.isFeatured = true;
    await listing.save();
    return ApiResponse.success(
      res,
      { listing },
      'All active listings are automatically featured on the Premium plan.'
    );
  }

  // Basic plan: allow 1 boosted listing at a time
  if (listing.isFeatured) {
    listing.isFeatured = false;
    await listing.save();
    return ApiResponse.success(res, { listing }, 'Listing boost removed.');
  }

  // Move boost to the selected listing
  await Listing.updateMany(
    { provider: req.user.id, _id: { $ne: listing._id } },
    { $set: { isFeatured: false } }
  );
  listing.isFeatured = true;
  await listing.save();

  return ApiResponse.success(
    res,
    { listing },
    `"${listing.title}" is now your boosted featured listing!`
  );
});

/**
 * @desc    Get all reviews across the provider's listings
 * @route   GET /api/v1/provider/reviews
 * @access  Private (Provider)
 */
const getProviderReviews = asyncHandler(async (req, res) => {
  const providerListings = await Listing.find({ provider: req.user.id }).select('_id title');
  const listingIds = providerListings.map((l) => l._id);

  const reviews = await Review.find({ listing: { $in: listingIds }, isHidden: false })
    .sort({ createdAt: -1 })
    .populate('user', 'name avatar role college')
    .populate('listing', 'title category area images');

  const totalReviews = reviews.length;
  const avgRating =
    totalReviews > 0
      ? Math.round((reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalReviews) * 10) / 10
      : 0;
  const unrepliedCount = reviews.filter((r) => !r.providerReply?.message).length;

  return ApiResponse.success(
    res,
    {
      reviews,
      summary: {
        totalReviews,
        avgRating,
        unrepliedCount,
      },
      listings: providerListings,
    },
    'Provider reviews retrieved successfully.'
  );
});

/**
 * @desc    Provider earnings report for Recharts (monthly earnings + bookings by status)
 * @route   GET /api/v1/provider/earnings
 * @access  Private (Provider)
 */
const getProviderEarnings = asyncHandler(async (req, res) => {
  const providerObjectId = new mongoose.Types.ObjectId(req.user.id);
  const months = getLastMonths(6);
  const rangeStart = new Date(months[0].year, months[0].month - 1, 1);

  const [monthlyAgg, statusAgg, recentTransactions] = await Promise.all([
    Booking.aggregate([
      {
        $match: {
          provider: providerObjectId,
          status: { $in: ['paid', 'completed'] },
          createdAt: { $gte: rangeStart },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          gross: { $sum: '$tokenAmount' },
          commission: { $sum: '$commissionAmount' },
          bookings: { $sum: 1 },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { provider: providerObjectId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          amount: { $sum: '$tokenAmount' },
        },
      },
    ]),
    Booking.find({
      provider: providerObjectId,
      status: { $in: ['paid', 'completed', 'cancelled'] },
    })
      .sort({ createdAt: -1 })
      .limit(15)
      .populate('listing', 'title category')
      .populate('student', 'name email'),
  ]);

  const monthlyMap = new Map();
  monthlyAgg.forEach((row) => {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`;
    monthlyMap.set(key, row);
  });

  const monthlyEarnings = months.map((m) => {
    const row = monthlyMap.get(m.key);
    const gross = row?.gross || 0;
    const commission = row?.commission || 0;
    return {
      month: m.label,
      key: m.key,
      gross,
      commission,
      net: Math.max(0, gross - commission),
      bookings: row?.bookings || 0,
    };
  });

  const statusLabels = {
    requested: 'Pending',
    approved: 'Approved',
    paid: 'Paid',
    completed: 'Completed',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
  };

  const bookingsByStatus = statusAgg.map((row) => ({
    status: row._id,
    name: statusLabels[row._id] || row._id,
    count: row.count,
    amount: row.amount || 0,
  }));

  const totals = statusAgg.reduce(
    (acc, row) => {
      acc.totalBookings += row.count;
      if (['paid', 'completed'].includes(row._id)) {
        acc.grossEarnings += row.amount || 0;
      }
      return acc;
    },
    { totalBookings: 0, grossEarnings: 0 }
  );

  const paidStats = await Booking.aggregate([
    {
      $match: {
        provider: providerObjectId,
        status: { $in: ['paid', 'completed'] },
      },
    },
    {
      $group: {
        _id: null,
        gross: { $sum: '$tokenAmount' },
        commission: { $sum: '$commissionAmount' },
        count: { $sum: 1 },
      },
    },
  ]);

  const totalGross = paidStats[0]?.gross || 0;
  const totalCommission = paidStats[0]?.commission || 0;
  const totalNet = Math.max(0, totalGross - totalCommission);
  const paidBookingsCount = paidStats[0]?.count || 0;

  return ApiResponse.success(
    res,
    {
      summary: {
        totalGross,
        totalCommission,
        totalNet,
        paidBookingsCount,
        totalBookings: totals.totalBookings,
        avgPayout: paidBookingsCount > 0 ? Math.round(totalNet / paidBookingsCount) : 0,
      },
      monthlyEarnings,
      bookingsByStatus,
      transactions: recentTransactions.map((b) => ({
        _id: b._id,
        bookingCode: b.bookingCode,
        listingTitle: b.listing?.title || 'Listing',
        studentName: b.student?.name || 'Student',
        status: b.status,
        tokenAmount: b.tokenAmount || 0,
        commissionAmount: b.commissionAmount || 0,
        netAmount:
          b.status === 'cancelled'
            ? 0
            : Math.max(0, (b.tokenAmount || 0) - (b.commissionAmount || 0)),
        date: b.paymentDetails?.paidAt || b.createdAt,
      })),
    },
    'Provider earnings report retrieved successfully.'
  );
});

/**
 * @desc    Get provider KYC / verification status and submitted documents
 * @route   GET /api/v1/provider/verification
 * @access  Private (Provider)
 */
const getVerificationStatus = asyncHandler(async (req, res) => {
  const [user, listings] = await Promise.all([
    User.findById(req.user.id).select('name email isVerified providerDetails'),
    Listing.find({ provider: req.user.id, status: { $ne: 'archived' } })
      .select('title category verificationStatus rejectionReason verificationDocuments verifiedAt createdAt')
      .sort({ createdAt: -1 }),
  ]);

  const details = user?.providerDetails || {};
  const derivedStatus =
    details.verificationStatus && details.verificationStatus !== 'unverified'
      ? details.verificationStatus
      : details.idDocumentUrl && details.propertyProofUrl
      ? 'pending'
      : 'unverified';

  return ApiResponse.success(
    res,
    {
      verification: {
        status: derivedStatus,
        businessName: details.businessName || '',
        gstNumber: details.gstNumber || '',
        idDocumentUrl: details.idDocumentUrl || '',
        propertyProofUrl: details.propertyProofUrl || '',
        rejectionReason: details.verificationRejectionReason || '',
        submittedAt: details.verificationSubmittedAt || null,
        verifiedAt: details.verificationVerifiedAt || null,
        storageMode: isFirebaseConfigured() ? 'firebase' : 'local',
      },
      listings,
    },
    'Verification status retrieved successfully.'
  );
});

/**
 * @desc    Upload provider ID proof & property proof documents (sets status to pending)
 * @route   POST /api/v1/provider/verification
 * @access  Private (Provider)
 */
const submitVerificationDocs = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return next(new ApiError(404, 'User account not found.'));
  }

  const idFile = req.files?.idDocument?.[0];
  const propertyFile = req.files?.propertyProof?.[0];
  const { businessName, gstNumber, listingId } = req.body;

  if (!idFile && !propertyFile && !user.providerDetails?.idDocumentUrl && !user.providerDetails?.propertyProofUrl) {
    return next(
      new ApiError(400, 'Please upload your ID proof and/or property proof document.')
    );
  }

  let idDocResult = null;
  let propertyDocResult = null;

  if (idFile) {
    idDocResult = await processUploadedDocument(idFile);
    user.providerDetails.idDocumentUrl = idDocResult.url;
  }
  if (propertyFile) {
    propertyDocResult = await processUploadedDocument(propertyFile);
    user.providerDetails.propertyProofUrl = propertyDocResult.url;
  }

  if (typeof businessName === 'string' && businessName.trim()) {
    user.providerDetails.businessName = businessName.trim();
  }
  if (typeof gstNumber === 'string') {
    user.providerDetails.gstNumber = gstNumber.trim();
  }

  user.providerDetails.verificationStatus = 'pending';
  user.providerDetails.verificationRejectionReason = '';
  user.providerDetails.verificationSubmittedAt = new Date();
  user.markModified('providerDetails');
  await user.save();

  // Also attach documents to the specified listing (or skip if none selected)
  if (listingId) {
    const listing = await Listing.findOne({ _id: listingId, provider: req.user.id });
    if (listing) {
      if (idDocResult) {
        listing.verificationDocuments.push({
          docType: 'id_proof',
          documentUrl: idDocResult.url,
          title: idDocResult.originalName,
          uploadedAt: new Date(),
        });
      }
      if (propertyDocResult) {
        listing.verificationDocuments.push({
          docType: 'property_deed',
          documentUrl: propertyDocResult.url,
          title: propertyDocResult.originalName,
          uploadedAt: new Date(),
        });
      }
      if (listing.verificationStatus !== 'verified') {
        listing.verificationStatus = 'pending';
        listing.rejectionReason = '';
      }
      await listing.save();
    }
  }

  return ApiResponse.success(
    res,
    {
      verification: {
        status: user.providerDetails.verificationStatus,
        businessName: user.providerDetails.businessName,
        gstNumber: user.providerDetails.gstNumber,
        idDocumentUrl: user.providerDetails.idDocumentUrl,
        propertyProofUrl: user.providerDetails.propertyProofUrl,
        rejectionReason: user.providerDetails.verificationRejectionReason,
        submittedAt: user.providerDetails.verificationSubmittedAt,
        storageMode: isFirebaseConfigured() ? 'firebase' : 'local',
      },
    },
    'Verification documents uploaded successfully. Status is now Pending review.'
  );
});

module.exports = {
  getProviderOverview,
  getProviderListings,
  toggleListingBoost,
  getProviderReviews,
  getProviderEarnings,
  getVerificationStatus,
  submitVerificationDocs,
};
