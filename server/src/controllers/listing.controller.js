const Listing = require('../models/Listing');
const Review = require('../models/Review');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const { processUploadedImages } = require('../utils/fileUpload');
const { QueryCache, queryCache, invalidateListingCache } = require('../utils/cache');
const {
  enforceListingLimit,
  getProviderSubscriptionSummary,
} = require('../services/subscription.service');

// Safe public provider field projection (excludes passwordHash, tokens, and KYC docs)
const PUBLIC_PROVIDER_FIELDS =
  'name phone avatar isVerified providerDetails.businessName providerDetails.verificationStatus';

// Default landmark: MITAOE Alandi coordinates [longitude, latitude]
const MITAOE_COORDINATES = [73.8912, 18.6756];

/**
 * Escapes special regular expression characters in a user-provided string.
 * @param {string} value - Raw text value
 * @returns {string} Escaped regex-safe string
 */
const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Checks whether a location string represents the default campus-wide search
 * (i.e. no text filter should be applied; sort by distance from MITAOE).
 * @param {string} location - Raw location query parameter
 * @returns {boolean} True when location means "no location text filter"
 */
const isDefaultCampusLocation = (location) => {
  if (!location || typeof location !== 'string') return true;
  const normalized = location.trim().toLowerCase();
  return [
    '',
    'all',
    'all areas',
    'all alandi areas',
    'near mitaoe campus, alandi',
    'near mitaoe campus',
    'near mitaoe (alandi)',
  ].includes(normalized);
};

/**
 * Checks whether a location string specifically asks for proximity to MITAOE.
 * @param {string} location - Raw location query parameter
 * @returns {boolean} True when sorting by distance is preferred
 */
const isNearMitaoeLocation = (location) => {
  if (!location || typeof location !== 'string') return false;
  const normalized = location.trim().toLowerCase();
  return [
    'near mitaoe campus, alandi',
    'near mitaoe campus',
    'near mitaoe (alandi)',
  ].includes(normalized);
};

/**
 * Helper to build matching query for both find and $geoNear.
 */
const buildMatchQuery = (queryParams) => {
  const {
    q,
    location,
    category,
    types,
    minPrice,
    maxPrice,
    genderType,
    facilities,
    verifiedOnly,
    availableOnly,
    minRating,
  } = queryParams;

  const match = { status: 'active' };
  const andConditions = [];

  // 1. Text Search across title, description, area, address, city, facilities
  if (q && q.trim()) {
    const qRegex = new RegExp(escapeRegex(q.trim()), 'i');
    andConditions.push({
      $or: [
        { title: qRegex },
        { description: qRegex },
        { area: qRegex },
        { address: qRegex },
        { city: qRegex },
        { facilities: { $in: [qRegex] } },
      ],
    });
  }

  // 1b. Location Filter (case-insensitive match on area, address, or city)
  // Default campus label ("Near MITAOE Campus, Alandi") is treated as no filter.
  if (location && !isDefaultCampusLocation(location)) {
    const locationTerms = location
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean);

    if (locationTerms.length > 0) {
      const locationOr = locationTerms.flatMap((term) => {
        const locRegex = new RegExp(escapeRegex(term), 'i');
        return [
          { area: locRegex },
          { address: locRegex },
          { city: locRegex },
        ];
      });
      andConditions.push({ $or: locationOr });
    }
  }

  if (andConditions.length === 1) {
    match.$or = andConditions[0].$or;
  } else if (andConditions.length > 1) {
    match.$and = andConditions;
  }

  // 2. Category / Multi-Type filtering (supports comma-separated values)
  const rawTypes = types || category;
  if (rawTypes && rawTypes !== 'all') {
    const typeList = (Array.isArray(rawTypes) ? rawTypes : String(rawTypes).split(','))
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t && t !== 'all');
    if (typeList.length === 1) {
      match.category = typeList[0];
    } else if (typeList.length > 1) {
      match.category = { $in: typeList };
    }
  }

  // 3. Price Range
  if (minPrice !== undefined || maxPrice !== undefined) {
    match.price = {};
    if (minPrice !== undefined) match.price.$gte = Number(minPrice);
    if (maxPrice !== undefined) match.price.$lte = Number(maxPrice);
  }

  // 4. Gender Type
  if (genderType && genderType !== 'all') {
    match.genderType = { $in: [genderType, 'all'] };
  }

  // 5. Verification Filter
  if (verifiedOnly === 'true' || verifiedOnly === true) {
    match.verificationStatus = 'verified';
  }

  // 6. Available Units Only
  if (availableOnly === 'true' || availableOnly === true) {
    match.availableUnits = { $gt: 0 };
  }

  // 7. Minimum Rating
  if (minRating) {
    match.avgRating = { $gte: Number(minRating) };
  }

  // 8. Facilities (all must be present)
  if (facilities) {
    const facilitiesList = Array.isArray(facilities)
      ? facilities
      : facilities.split(',').map((f) => f.trim());
    match.facilities = { $all: facilitiesList };
  }

  return match;
};

/**
 * @desc    Get listings with filters, $geoNear spatial distance, sorting & pagination
 * @route   GET /api/v1/listings or GET /api/listings
 * @access  Public
 */
const getListings = asyncHandler(async (req, res, next) => {
  const {
    lat,
    lng,
    maxDistance, // in km (default 15 km)
    location,
    sort,
    page = 1,
    limit = 12,
  } = req.query;

  const effectiveSort = sort || (isNearMitaoeLocation(location) ? 'nearest' : 'newest');

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const cacheKey = QueryCache.buildKey('listings:search', {
    ...req.query,
    page: pageNum,
    limit: limitNum,
    sort: effectiveSort,
  });
  const cachedPayload = queryCache.get(cacheKey);
  if (cachedPayload) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
    return ApiResponse.success(res, cachedPayload, 'Listings retrieved successfully (cached)');
  }

  const matchQuery = buildMatchQuery(req.query);

  // Sorting definitions (featured listings receive ranking boost across discovery sorts)
  let sortCriteria = { isFeatured: -1, createdAt: -1 };
  if (effectiveSort === 'popularity') sortCriteria = { isFeatured: -1, views: -1, reviewCount: -1 };
  if (effectiveSort === 'price_asc') sortCriteria = { price: 1, isFeatured: -1 };
  if (effectiveSort === 'price_desc') sortCriteria = { price: -1, isFeatured: -1 };
  if (effectiveSort === 'rating_desc') sortCriteria = { isFeatured: -1, avgRating: -1, reviewCount: -1 };
  if (effectiveSort === 'newest') sortCriteria = { isFeatured: -1, createdAt: -1 };

  // Case A: Geo-Spatial query using $geoNear when lat and lng are provided
  if (lat && lng) {
    const radiusMeters = maxDistance ? Number(maxDistance) * 1000 : 15000; // default 15km

    const pipeline = [
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          distanceField: 'distanceMeters',
          maxDistance: radiusMeters,
          spherical: true,
          query: matchQuery,
        },
      },
      {
        $addFields: {
          distanceKm: { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: 'provider',
          foreignField: '_id',
          as: 'provider',
        },
      },
      {
        $unwind: {
          path: '$provider',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          'provider.passwordHash': 0,
          'provider.resetPasswordToken': 0,
          'provider.resetPasswordExpire': 0,
          'provider.firebaseUid': 0,
          'provider.email': 0,
          'provider.savedListings': 0,
          'provider.providerDetails.idDocumentUrl': 0,
          'provider.providerDetails.propertyProofUrl': 0,
          'provider.providerDetails.gstNumber': 0,
          'provider.__v': 0,
        },
      },
    ];

    // If sorting by nearest, boost featured listings while keeping proximity order
    if (effectiveSort === 'nearest') {
      pipeline.push({ $sort: { isFeatured: -1, distanceMeters: 1 } });
    } else {
      pipeline.push({ $sort: sortCriteria });
    }

    // Facet for pagination and total count
    pipeline.push({
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [{ $skip: skip }, { $limit: limitNum }],
      },
    });

    const results = await Listing.aggregate(pipeline);
    const total = results[0]?.metadata[0]?.total || 0;
    const listings = results[0]?.data || [];

    const payload = {
      listings,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum) || 1,
        limit: limitNum,
      },
    };
    queryCache.set(cacheKey, payload, 60 * 1000);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');

    return ApiResponse.success(
      res,
      payload,
      'Listings retrieved successfully with spatial calculations'
    );
  }

  // Case B: Standard search query (No lat/lng)
  if (effectiveSort === 'nearest') {
    sortCriteria = { isFeatured: -1, distanceFromCollege: 1 };
  }

  const [total, listings] = await Promise.all([
    Listing.countDocuments(matchQuery),
    Listing.find(matchQuery)
      .sort(sortCriteria)
      .skip(skip)
      .limit(limitNum)
      .populate('provider', PUBLIC_PROVIDER_FIELDS)
      .lean(),
  ]);

  const payload = {
    listings,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      limit: limitNum,
    },
  };
  queryCache.set(cacheKey, payload, 60 * 1000);
  res.setHeader('X-Cache', 'MISS');
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');

  return ApiResponse.success(res, payload, 'Listings retrieved successfully');
});

/**
 * @desc    Get single listing with nearby services (< 1 km) and similar listings
 * @route   GET /api/v1/listings/:id or GET /api/listings/:id
 * @access  Public
 */
const getListingById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  let listing;
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    listing = await Listing.findById(id).populate(
      'provider',
      PUBLIC_PROVIDER_FIELDS
    );
  } else {
    listing = await Listing.findOne({ slug: id }).populate(
      'provider',
      PUBLIC_PROVIDER_FIELDS
    );
  }

  if (!listing) {
    return next(new ApiError(404, 'The requested listing does not exist.'));
  }

  // 1. Increment view count asynchronously
  Listing.findByIdAndUpdate(listing._id, { $inc: { views: 1 } }).exec();

  // 2. Track recently viewed in ActivityLog if user is authenticated
  if (req.user) {
    ActivityLog.create({
      user: req.user.id,
      action: 'view_listing',
      listing: listing._id,
      metadata: {
        category: listing.category,
        price: listing.price,
        area: listing.area,
      },
      ipAddress: req.ip || '',
      userAgent: req.headers['user-agent'] || '',
    }).catch((err) => console.warn('ActivityLog record skipped:', err.message));
  }

  // 3. Find Nearby Services within 1 km (1,000 meters) using GeoJSON $near
  let nearbyServices = [];
  try {
    nearbyServices = await Listing.find({
      _id: { $ne: listing._id },
      status: 'active',
      category: { $ne: listing.category }, // Complementary services (messes, laundry, transport, clinics)
      location: {
        $near: {
          $geometry: listing.location,
          $maxDistance: 1000, // 1 km radius
        },
      },
    })
      .limit(4)
      .select('title category price priceUnit address area location avgRating reviewCount images');
  } catch (err) {
    console.warn('Nearby services query fallback:', err.message);
  }

  // 4. Find Similar Listings (Same category, similar budget)
  const priceMargin = listing.price * 0.35;
  const similarListings = await Listing.find({
    _id: { $ne: listing._id },
    category: listing.category,
    status: 'active',
    price: {
      $gte: Math.max(0, listing.price - priceMargin),
      $lte: listing.price + priceMargin,
    },
  })
    .limit(4)
    .select('title category price priceUnit address area location avgRating reviewCount images availableUnits');

  // 5. Fetch Stay-Verified Reviews
  const reviews = await Review.find({ listing: listing._id, isHidden: false })
    .sort({ createdAt: -1 })
    .populate('user', 'name avatar role college');

  return ApiResponse.success(
    res,
    {
      listing,
      nearbyServices,
      similarListings,
      reviews,
    },
    'Listing details retrieved'
  );
});

/**
 * @desc    Create new listing with image upload support (up to 8 images)
 * @route   POST /api/v1/listings or POST /api/listings
 * @access  Private (Provider, Admin)
 */
const createListing = asyncHandler(async (req, res, next) => {
  const desiredStatus = req.body.status === 'inactive' ? 'inactive' : 'active';
  let subSummary = null;

  // Enforce subscription plan active listing limit for providers
  if (req.user.role === 'provider' && desiredStatus === 'active') {
    subSummary = await enforceListingLimit(req.user.id);
  }

  const listingData = {
    ...req.body,
    provider: req.user.id,
    status: desiredStatus,
  };

  // Prevent providers from self-setting arbitrary verification or featured flags
  if (req.user.role === 'provider') {
    delete listingData.verificationStatus;
    delete listingData.verifiedBy;
    delete listingData.verifiedAt;
    listingData.isFeatured = false;
    if (subSummary?.tier === 'premium') {
      listingData.isFeatured = true;
    } else if (subSummary?.tier === 'basic' && subSummary.boostedCount === 0) {
      listingData.isFeatured = true;
    }
  }

  // Process uploaded images from Multer
  let processedImages = [];
  if (req.files && req.files.length > 0) {
    processedImages = await processUploadedImages(req.files);
  } else if (req.body.images && Array.isArray(req.body.images)) {
    processedImages = req.body.images;
  } else if (typeof req.body.images === 'string') {
    try {
      const parsed = JSON.parse(req.body.images);
      if (Array.isArray(parsed)) processedImages = parsed;
    } catch {
      // ignore invalid JSON string
    }
  }

  if (processedImages.length > 0) {
    listingData.images = processedImages;
  }

  // Handle coordinates [longitude, latitude]
  if (req.body.coordinates) {
    const coords = Array.isArray(req.body.coordinates)
      ? req.body.coordinates.map(Number)
      : JSON.parse(req.body.coordinates).map(Number);
    listingData.location = {
      type: 'Point',
      coordinates: coords,
    };
  }

  // Parse JSON string arrays if sent via multipart/form-data
  if (typeof listingData.facilities === 'string') {
    try {
      listingData.facilities = JSON.parse(listingData.facilities);
    } catch {
      listingData.facilities = listingData.facilities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  if (typeof listingData.rules === 'string') {
    try {
      listingData.rules = JSON.parse(listingData.rules);
    } catch {
      listingData.rules = listingData.rules
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  // Auto-verify if created by Admin
  if (req.user.role === 'admin') {
    listingData.verificationStatus = 'verified';
    listingData.verifiedBy = req.user.id;
    listingData.verifiedAt = new Date();
  }

  const listing = await Listing.create(listingData);
  invalidateListingCache();

  return ApiResponse.created(res, { listing }, 'Listing created successfully');
});

/**
 * @desc    Update existing listing
 * @route   PUT /api/v1/listings/:id or PUT /api/listings/:id
 * @access  Private (Owner Provider, Admin)
 */
const updateListing = asyncHandler(async (req, res, next) => {
  let listing = await Listing.findById(req.params.id);

  if (!listing) {
    return next(new ApiError(404, 'Listing not found'));
  }

  // Check ownership
  if (listing.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ApiError(403, 'You are not authorized to update this listing.'));
  }

  // Enforce plan limit if provider is reactivating a paused/archived listing
  if (
    req.user.role === 'provider' &&
    req.body.status === 'active' &&
    listing.status !== 'active'
  ) {
    await enforceListingLimit(req.user.id, { excludeListingId: listing._id });
  }

  const updateData = { ...req.body };

  // Prevent providers from mutating verification fields directly
  if (req.user.role === 'provider') {
    delete updateData.verificationStatus;
    delete updateData.verifiedBy;
    delete updateData.verifiedAt;
    delete updateData.isFeatured;
    delete updateData.provider;
    if (updateData.status === 'active' && listing.status !== 'active') {
      const subSummary = await getProviderSubscriptionSummary(req.user.id);
      if (subSummary.tier === 'premium') {
        updateData.isFeatured = true;
      }
    }
  }

  // Handle retained existing images + newly uploaded images
  let baseImages = listing.images || [];
  if (req.body.existingImages !== undefined) {
    try {
      const parsedExisting =
        typeof req.body.existingImages === 'string'
          ? JSON.parse(req.body.existingImages)
          : req.body.existingImages;
      if (Array.isArray(parsedExisting)) {
        baseImages = parsedExisting;
      }
    } catch {
      // keep existing images if malformed
    }
    delete updateData.existingImages;
  }

  if (req.files && req.files.length > 0) {
    const newImages = await processUploadedImages(req.files);
    updateData.images = [...baseImages, ...newImages]
      .slice(0, 8)
      .map((img, idx) => ({ ...img, isPrimary: idx === 0 }));
  } else if (req.body.existingImages !== undefined) {
    updateData.images = baseImages
      .slice(0, 8)
      .map((img, idx) => ({ ...img, isPrimary: idx === 0 }));
  }

  // Parse JSON string arrays if sent via multipart/form-data
  if (typeof updateData.facilities === 'string') {
    try {
      updateData.facilities = JSON.parse(updateData.facilities);
    } catch {
      updateData.facilities = updateData.facilities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  if (typeof updateData.rules === 'string') {
    try {
      updateData.rules = JSON.parse(updateData.rules);
    } catch {
      updateData.rules = updateData.rules
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }

  if (req.body.coordinates) {
    const coords = Array.isArray(req.body.coordinates)
      ? req.body.coordinates.map(Number)
      : JSON.parse(req.body.coordinates).map(Number);
    updateData.location = {
      type: 'Point',
      coordinates: coords,
    };
    delete updateData.coordinates;
  }

  listing = await Listing.findByIdAndUpdate(req.params.id, updateData, {
    new: true,
    runValidators: true,
  });
  invalidateListingCache();

  return ApiResponse.success(res, { listing }, 'Listing updated successfully');
});

/**
 * @desc    Soft delete / archive listing
 * @route   DELETE /api/v1/listings/:id or DELETE /api/listings/:id
 * @access  Private (Owner Provider, Admin)
 */
const deleteListing = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id);

  if (!listing) {
    return next(new ApiError(404, 'Listing not found'));
  }

  if (listing.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ApiError(403, 'You are not authorized to delete this listing.'));
  }

  listing.status = 'archived';
  await listing.save();
  invalidateListingCache();

  return ApiResponse.success(res, null, 'Listing archived successfully');
});

/**
 * @desc    Get real-time availability for a listing
 * @route   GET /api/v1/listings/:id/availability
 * @access  Public
 */
const getListingAvailability = asyncHandler(async (req, res, next) => {
  const listing = await Listing.findById(req.params.id).select(
    'title availableUnits totalUnits category status'
  );

  if (!listing) {
    return next(new ApiError(404, 'Listing not found'));
  }

  let availabilityBadge = 'Immediate Move-in Available';
  if (listing.availableUnits === 0) {
    availabilityBadge = 'Fully Booked';
  } else if (listing.availableUnits <= 2) {
    availabilityBadge = `Only ${listing.availableUnits} Left!`;
  }

  return ApiResponse.success(
    res,
    {
      listingId: listing._id,
      title: listing.title,
      availableUnits: listing.availableUnits,
      totalUnits: listing.totalUnits,
      isAvailable: listing.availableUnits > 0,
      badge: availabilityBadge,
      occupancyPercentage: Math.round(
        ((listing.totalUnits - listing.availableUnits) / listing.totalUnits) * 100
      ),
    },
    'Availability retrieved'
  );
});

/**
 * @desc    Provider updates room/bed availability & broadcasts via Socket.io
 * @route   PATCH /api/v1/listings/:id/availability
 * @access  Private (Owner Provider, Admin)
 */
const updateListingAvailability = asyncHandler(async (req, res, next) => {
  const { availableUnits, totalUnits } = req.body;

  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    return next(new ApiError(404, 'Listing not found'));
  }

  // Authorization check
  if (listing.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return next(new ApiError(403, 'You are not authorized to change availability for this space.'));
  }

  if (availableUnits !== undefined) {
    listing.availableUnits = Number(availableUnits);
  }
  if (totalUnits !== undefined) {
    listing.totalUnits = Number(totalUnits);
  }

  await listing.save();
  invalidateListingCache();

  let badge = 'Immediate Move-in Available';
  if (listing.availableUnits === 0) {
    badge = 'Fully Booked';
  } else if (listing.availableUnits <= 2) {
    badge = `Only ${listing.availableUnits} Left!`;
  }

  // Broadcast real-time Socket.io event if io instance is configured
  const io = req.app.get('io');
  if (io) {
    const payload = {
      listingId: listing._id.toString(),
      title: listing.title,
      availableUnits: listing.availableUnits,
      totalUnits: listing.totalUnits,
      isAvailable: listing.availableUnits > 0,
      badge,
      updatedAt: new Date().toISOString(),
    };

    // Broadcast globally to all connected browsers & specific listing room
    io.emit('availability_updated', payload);
    io.to(`listing_${listing._id}`).emit('room_availability', payload);
  }

  return ApiResponse.success(
    res,
    {
      listingId: listing._id,
      availableUnits: listing.availableUnits,
      totalUnits: listing.totalUnits,
      badge,
    },
    'Listing availability updated and broadcast to all users.'
  );
});

/**
 * @desc    Save/unsave listing bookmark
 * @route   POST /api/v1/listings/:id/save
 * @access  Private (Authenticated)
 */
const toggleSaveListing = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const listing = await Listing.findById(id);
  if (!listing) {
    return next(new ApiError(404, 'Listing not found'));
  }

  const user = await User.findById(req.user.id);
  const isSaved = user.savedListings.some((item) => item.toString() === id);

  if (isSaved) {
    user.savedListings = user.savedListings.filter((item) => item.toString() !== id);
    await user.save();
    return ApiResponse.success(res, { isSaved: false }, 'Listing removed from saved wishlist');
  } else {
    user.savedListings.push(id);
    await user.save();

    // Log save activity
    ActivityLog.create({
      user: req.user.id,
      action: 'save_listing',
      listing: listing._id,
      metadata: { category: listing.category },
    }).catch(() => {});

    return ApiResponse.success(res, { isSaved: true }, 'Listing saved to wishlist');
  }
});

/**
 * @desc    Get top featured verified listings for homepage
 * @route   GET /api/v1/listings/featured
 * @access  Public
 */
const getFeaturedListings = asyncHandler(async (req, res, next) => {
  const cacheKey = 'listings:featured';
  const cached = queryCache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    return ApiResponse.success(res, cached, 'Featured listings retrieved (cached)');
  }

  const featured = await Listing.find({
    status: 'active',
    verificationStatus: 'verified',
  })
    .sort({ isFeatured: -1, avgRating: -1, reviewCount: -1 })
    .limit(8)
    .populate('provider', 'name avatar isVerified')
    .lean();

  const payload = { listings: featured };
  queryCache.set(cacheKey, payload, 120 * 1000);
  res.setHeader('X-Cache', 'MISS');
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');

  return ApiResponse.success(res, payload, 'Featured listings retrieved');
});

/**
 * @desc    Get counts of active listings grouped by category
 * @route   GET /api/v1/listings/categories
 * @access  Public
 */
const getCategoryStats = asyncHandler(async (req, res, next) => {
  const cacheKey = 'listings:categories';
  const cached = queryCache.get(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');
    return ApiResponse.success(res, cached, 'Category statistics retrieved (cached)');
  }

  const stats = await Listing.aggregate([
    { $match: { status: 'active' } },
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        minPrice: { $min: '$price' },
      },
    },
  ]);

  const categoryMap = {
    pg: { count: 0, label: 'PGs & Coliving' },
    hostel: { count: 0, label: 'Student Hostels' },
    room: { count: 0, label: 'Independent Rooms' },
    flat: { count: 0, label: 'Flats & Apartments' },
    mess: { count: 0, label: 'Messes & Tiffins' },
    laundry: { count: 0, label: 'Campus Laundry' },
    transport: { count: 0, label: 'Transport & Shuttle' },
    healthcare: { count: 0, label: 'Healthcare & Clinics' },
    other: { count: 0, label: 'Daily Essentials' },
  };

  stats.forEach((item) => {
    if (categoryMap[item._id]) {
      categoryMap[item._id].count = item.count;
      categoryMap[item._id].minPrice = item.minPrice;
    }
  });

  const payload = { categories: categoryMap };
  queryCache.set(cacheKey, payload, 120 * 1000);
  res.setHeader('X-Cache', 'MISS');
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=120');

  return ApiResponse.success(res, payload, 'Category statistics retrieved');
});

module.exports = {
  getListings,
  getFeaturedListings,
  getCategoryStats,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getListingAvailability,
  updateListingAvailability,
  toggleSaveListing,
};
