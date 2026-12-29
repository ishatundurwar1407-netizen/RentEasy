const { Listing, ActivityLog, Booking, User } = require('../models');

/**
 * Default MITAOE Campus, Alandi coordinates [longitude, latitude]
 */
const CAMPUS_DEFAULT = {
  lng: 73.8926,
  lat: 18.6754,
};

/**
 * Normalized weights for the hybrid recommendation engine (sum = 1.00)
 */
const WEIGHTS = {
  budget: 0.20,
  distance: 0.15,
  facilities: 0.15,
  rating: 0.15,
  verification: 0.10,
  availability: 0.10,
  history: 0.15,
};

/**
 * Maximum practical campus radius for linear distance decay (in km)
 */
const MAX_DISTANCE_KM = 5;

/**
 * Global prior rating & smoothing factor for Bayesian rating score
 */
const BAYESIAN_PRIOR_MEAN = 3.8;
const BAYESIAN_MIN_VOTES = 5;

/**
 * Normalize facility strings for reliable comparison (e.g. "Wi-Fi" -> "wifi")
 * @param {string} raw
 * @returns {string}
 */
const normalizeToken = (raw) => {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_')
    .replace(/[^a-z0-9_]/g, '');
};

/**
 * Map facility aliases so user preferences match varied listing tags
 * @param {string} token
 * @returns {string}
 */
const canonicalFacility = (token) => {
  const t = normalizeToken(token);
  const aliases = {
    wi_fi: 'wifi',
    internet: 'wifi',
    high_speed_wifi: 'wifi',
    attached_bath: 'attached_bathroom',
    attached_washroom: 'attached_bathroom',
    bath: 'attached_bathroom',
    food: 'meals',
    mess: 'meals',
    tiffin: 'meals',
    breakfast: 'meals',
    dinner: 'meals',
    air_conditioning: 'ac',
    geyser: 'hot_water',
    water_heater: 'hot_water',
    bike_parking: 'parking',
    two_wheeler_parking: 'parking',
    security: 'cctv',
    security_guard: 'cctv',
    guard: 'cctv',
    laundry: 'washing_machine',
    power: 'power_backup',
    inverter: 'power_backup',
    generator: 'power_backup',
    backup: 'power_backup',
    desk: 'study_table',
    study: 'study_table',
    ro_water: 'drinking_water',
    purifier: 'drinking_water',
  };
  return aliases[t] || t;
};

/**
 * Build canonical Set of facilities for a list of strings
 * @param {string[]} list
 * @returns {Set<string>}
 */
const toFacilitySet = (list = []) => {
  const set = new Set();
  for (const item of list) {
    const canon = canonicalFacility(item);
    if (canon) set.add(canon);
  }
  return set;
};

/**
 * Check gender compatibility between student preference and listing genderType
 * @param {string} genderPref - 'male' | 'female' | 'any'
 * @param {string} listingGender - 'boys' | 'girls' | 'co-ed' | 'all'
 * @returns {boolean}
 */
const isGenderCompatible = (genderPref, listingGender) => {
  if (!genderPref || genderPref === 'any') return true;
  if (!listingGender || listingGender === 'all' || listingGender === 'co-ed') return true;
  if (genderPref === 'male' && listingGender === 'girls') return false;
  if (genderPref === 'female' && listingGender === 'boys') return false;
  return true;
};

/**
 * Score how well a listing price fits the student's budget range [min, max].
 * Returns a normalized score in [0, 1].
 * @param {number} price
 * @param {number} budgetMin
 * @param {number} budgetMax
 * @returns {number}
 */
const computeBudgetScore = (price, budgetMin, budgetMax) => {
  const p = Number(price) || 0;
  const min = Math.max(0, Number(budgetMin) || 0);
  const max = Math.max(min + 500, Number(budgetMax) || 10000);

  if (p >= min && p <= max) {
    // Reward comfortable sweet-spot inside the range (slightly higher near lower-mid)
    return 1.0;
  }
  if (p < min) {
    // Slightly below min is still affordable, gentle penalty only if far below
    const diff = min - p;
    return Math.max(0.5, 1 - diff / Math.max(min, 2000) * 0.5);
  }
  // Above budgetMax: steeper linear decay over 50% overrun
  const overrunRatio = (p - max) / Math.max(max, 1000);
  return Math.max(0, 1 - overrunRatio * 1.6);
};

/**
 * Score proximity to campus (MITAOE, Alandi) with a small boost for preferred location match.
 * @param {Object} listing
 * @param {string} preferredLocation
 * @returns {number} in [0, 1]
 */
const computeDistanceScore = (listing, preferredLocation = '') => {
  const dist = typeof listing.distanceFromCollege === 'number'
    ? listing.distanceFromCollege
    : 2.0;
  let score = Math.max(0, 1 - dist / MAX_DISTANCE_KM);

  if (preferredLocation && preferredLocation.trim()) {
    const loc = preferredLocation.toLowerCase().trim();
    const areaText = `${listing.area || ''} ${listing.address || ''} ${listing.city || ''}`.toLowerCase();
    const parts = loc.split(/[/,]/).map((s) => s.trim()).filter(Boolean);
    if (parts.some((p) => p.length > 2 && areaText.includes(p))) {
      score = Math.min(1, score + 0.25);
    }
  }
  return score;
};

/**
 * Score facility overlap between student preferences and listing facilities.
 * @param {string[]} listingFacilities
 * @param {Set<string>} preferredSet
 * @returns {{ score: number, matchedCount: number }}
 */
const computeFacilityScore = (listingFacilities = [], preferredSet) => {
  if (!preferredSet || preferredSet.size === 0) {
    // Neutral-positive baseline scaled by richness of listing amenities
    const richness = Math.min(1, listingFacilities.length / 6);
    return { score: 0.4 + 0.6 * richness, matchedCount: 0 };
  }

  const listingSet = toFacilitySet(listingFacilities);
  let matchedCount = 0;
  for (const fac of preferredSet) {
    if (listingSet.has(fac)) matchedCount += 1;
  }

  // Substring fallback check (e.g. "hot_water" inside "24x7_hot_water_geyser")
  if (matchedCount < preferredSet.size) {
    const rawJoined = listingFacilities.map(normalizeToken).join(' ');
    for (const fac of preferredSet) {
      if (!listingSet.has(fac) && fac.length >= 3 && rawJoined.includes(fac)) {
        matchedCount += 1;
      }
    }
  }

  return {
    score: Math.min(1, matchedCount / preferredSet.size),
    matchedCount,
  };
};

/**
 * Bayesian-smoothed rating score normalized to [0, 1].
 * Prevents listings with 1 five-star review from outranking 20-review 4.8 listings.
 * @param {number} avgRating
 * @param {number} reviewCount
 * @returns {number}
 */
const computeRatingScore = (avgRating = 0, reviewCount = 0) => {
  const r = Number(avgRating) || 0;
  const v = Number(reviewCount) || 0;
  const weighted =
    (v / (v + BAYESIAN_MIN_VOTES)) * (r > 0 ? r : BAYESIAN_PRIOR_MEAN) +
    (BAYESIAN_MIN_VOTES / (v + BAYESIAN_MIN_VOTES)) * BAYESIAN_PRIOR_MEAN;
  return Math.max(0, Math.min(1, weighted / 5));
};

/**
 * Score verification trust tier.
 * @param {string} status
 * @returns {number}
 */
const computeVerificationScore = (status) => {
  if (status === 'verified') return 1.0;
  if (status === 'pending') return 0.35;
  return 0;
};

/**
 * Score live unit availability.
 * @param {number} availableUnits
 * @param {number} totalUnits
 * @returns {number}
 */
const computeAvailabilityScore = (availableUnits = 0, totalUnits = 1) => {
  if (availableUnits <= 0) return 0;
  const ratio = Math.min(1, availableUnits / Math.max(1, totalUnits));
  return 0.65 + 0.35 * ratio;
};

/**
 * Build user affinity profile from views, saves, and booking history.
 * @param {Array} viewLogs - recent ActivityLog docs (view_listing)
 * @param {Array} savedListings - Listing docs saved by user
 * @param {Array} bookings - Booking docs for user
 * @returns {Object} affinity signals
 */
const buildUserHistoryProfile = (viewLogs = [], savedListings = [], bookings = []) => {
  const categoryWeights = {};
  const areaWeights = {};
  const facilityWeights = {};
  const interactedIds = new Set();
  const activeBookedIds = new Set();
  const priceSamples = [];

  const bump = (map, key, weight) => {
    if (!key) return;
    const k = String(key).toLowerCase().trim();
    if (!k) return;
    map[k] = (map[k] || 0) + weight;
  };

  // Views (weight = 1.0, recency decayed)
  viewLogs.forEach((log, idx) => {
    const listing = log.listing;
    if (!listing || !listing._id) return;
    const decay = Math.pow(0.92, idx);
    const w = 1.0 * decay;
    interactedIds.add(String(listing._id));
    bump(categoryWeights, listing.category, w);
    bump(areaWeights, listing.area, w);
    if (listing.price) priceSamples.push({ price: listing.price, weight: w });
    for (const fac of listing.facilities || []) {
      bump(facilityWeights, canonicalFacility(fac), w * 0.5);
    }
  });

  // Saves (weight = 2.5)
  savedListings.forEach((listing) => {
    if (!listing || !listing._id) return;
    interactedIds.add(String(listing._id));
    bump(categoryWeights, listing.category, 2.5);
    bump(areaWeights, listing.area, 2.0);
    if (listing.price) priceSamples.push({ price: listing.price, weight: 2.5 });
    for (const fac of listing.facilities || []) {
      bump(facilityWeights, canonicalFacility(fac), 1.2);
    }
  });

  // Bookings (weight = 4.0)
  bookings.forEach((booking) => {
    const listing = booking.listing;
    if (!listing || !listing._id) return;
    const id = String(listing._id);
    interactedIds.add(id);
    if (['requested', 'approved', 'paid'].includes(booking.status)) {
      activeBookedIds.add(id);
    }
    bump(categoryWeights, listing.category, 4.0);
    bump(areaWeights, listing.area, 3.0);
    if (listing.price) priceSamples.push({ price: listing.price, weight: 4.0 });
    for (const fac of listing.facilities || []) {
      bump(facilityWeights, canonicalFacility(fac), 1.5);
    }
  });

  // Normalize maps to [0, 1] relative to max entry
  const normalizeMap = (map) => {
    const vals = Object.values(map);
    const max = vals.length > 0 ? Math.max(...vals) : 0;
    const out = {};
    if (max > 0) {
      for (const [k, v] of Object.entries(map)) {
        out[k] = v / max;
      }
    }
    return out;
  };

  let avgObservedPrice = null;
  if (priceSamples.length > 0) {
    const totalW = priceSamples.reduce((s, p) => s + p.weight, 0);
    avgObservedPrice = priceSamples.reduce((s, p) => s + p.price * p.weight, 0) / totalW;
  }

  return {
    categoryAffinity: normalizeMap(categoryWeights),
    areaAffinity: normalizeMap(areaWeights),
    facilityAffinity: normalizeMap(facilityWeights),
    avgObservedPrice,
    interactedIds,
    activeBookedIds,
    hasSignals: viewLogs.length > 0 || savedListings.length > 0 || bookings.length > 0,
  };
};

/**
 * Score how well a listing aligns with the student's historical behavior.
 * @param {Object} listing
 * @param {Object} historyProfile
 * @returns {{ score: number, reason: string | null }}
 */
const computeHistoryScore = (listing, historyProfile) => {
  if (!historyProfile.hasSignals) {
    return { score: 0.5, reason: null };
  }

  const catAff = historyProfile.categoryAffinity[String(listing.category).toLowerCase()] || 0;
  const areaAff = historyProfile.areaAffinity[String(listing.area).toLowerCase()] || 0;

  let priceAff = 0.5;
  if (historyProfile.avgObservedPrice && listing.price) {
    const diffRatio = Math.abs(listing.price - historyProfile.avgObservedPrice) / historyProfile.avgObservedPrice;
    priceAff = Math.max(0, 1 - diffRatio);
  }

  const facSet = toFacilitySet(listing.facilities);
  let facAffSum = 0;
  let facAffCount = 0;
  for (const fac of facSet) {
    if (historyProfile.facilityAffinity[fac]) {
      facAffSum += historyProfile.facilityAffinity[fac];
      facAffCount += 1;
    }
  }
  const facAff = facAffCount > 0 ? Math.min(1, facAffSum / Math.max(2, facAffCount)) : 0;

  const score = 0.40 * catAff + 0.25 * areaAff + 0.20 * priceAff + 0.15 * facAff;

  let reason = null;
  if (catAff >= 0.7 && areaAff >= 0.5) {
    reason = 'Matches your history';
  } else if (catAff >= 0.7) {
    reason = `Based on your ${listing.category.toUpperCase()} interest`;
  } else if (areaAff >= 0.7) {
    reason = `Near areas you browse`;
  }

  return { score: Math.min(1, score), reason };
};

/**
 * Generate human-readable "Why recommended" chips for a scored listing.
 * @param {Object} ctx
 * @returns {string[]}
 */
const buildWhyRecommended = ({
  listing,
  breakdown,
  matchedFacilities,
  preferredTypesSet,
  budgetMax,
  historyReason,
  isColdStart,
}) => {
  const reasons = [];

  if (isColdStart) {
    if (listing.verificationStatus === 'verified') reasons.push('Verified near campus');
    if (typeof listing.distanceFromCollege === 'number' && listing.distanceFromCollege <= 1.0) {
      reasons.push(`${listing.distanceFromCollege} km to MITAOE`);
    }
    if ((listing.avgRating || 0) >= 4.5) {
      reasons.push(`Top rated (${listing.avgRating}★)`);
    }
    if ((listing.views || 0) >= 15 || (listing.reviewCount || 0) >= 5) {
      reasons.push('Popular near MITAOE');
    }
    if (reasons.length === 0) reasons.push('Popular near MITAOE');
    return reasons.slice(0, 3);
  }

  if (breakdown.budget >= 0.95 && budgetMax) {
    reasons.push('Fits your budget');
  }
  if (preferredTypesSet && preferredTypesSet.has(listing.category)) {
    reasons.push(`Preferred type: ${listing.category.toUpperCase()}`);
  }
  if (typeof listing.distanceFromCollege === 'number' && listing.distanceFromCollege <= 0.8) {
    reasons.push(`Only ${listing.distanceFromCollege} km to MITAOE`);
  } else if (breakdown.distance >= 0.85) {
    reasons.push('Preferred area');
  }
  if (matchedFacilities >= 2) {
    reasons.push(`${matchedFacilities} matching facilities`);
  } else if (matchedFacilities === 1) {
    reasons.push('Matches your facility pick');
  }
  if (listing.verificationStatus === 'verified') {
    reasons.push('Verified stay');
  }
  if ((listing.avgRating || 0) >= 4.5) {
    reasons.push(`Rated ${listing.avgRating}★`);
  }
  if (historyReason) {
    reasons.push(historyReason);
  }
  if (listing.availableUnits > 0 && listing.availableUnits <= 3) {
    reasons.push(`Only ${listing.availableUnits} left`);
  }

  if (reasons.length === 0) {
    reasons.push('Popular near MITAOE');
  }

  return reasons.slice(0, 3);
};

/**
 * Compute content-based similarity between a seed (recently viewed) listing and a candidate.
 * @param {Object} seed
 * @param {Object} candidate
 * @returns {{ score: number, reason: string }}
 */
const computeListingSimilarity = (seed, candidate) => {
  let sim = 0;

  // Same category (0.35)
  if (candidate.category === seed.category) {
    sim += 0.35;
  }

  // Price proximity (0.25)
  if (seed.price > 0 && candidate.price > 0) {
    const diffRatio = Math.abs(candidate.price - seed.price) / seed.price;
    sim += 0.25 * Math.max(0, 1 - diffRatio);
  }

  // Shared facilities Jaccard (0.20)
  const seedFacs = toFacilitySet(seed.facilities);
  const candFacs = toFacilitySet(candidate.facilities);
  if (seedFacs.size > 0 && candFacs.size > 0) {
    let intersection = 0;
    for (const f of seedFacs) {
      if (candFacs.has(f)) intersection += 1;
    }
    const union = new Set([...seedFacs, ...candFacs]).size;
    sim += 0.20 * (intersection / union);
  }

  // Same area / distance closeness (0.10)
  if (seed.area && candidate.area && seed.area.toLowerCase() === candidate.area.toLowerCase()) {
    sim += 0.10;
  } else if (
    typeof seed.distanceFromCollege === 'number' &&
    typeof candidate.distanceFromCollege === 'number'
  ) {
    sim += 0.10 * Math.max(0, 1 - Math.abs(seed.distanceFromCollege - candidate.distanceFromCollege) / 3);
  }

  // Gender & rating quality (0.10)
  if (candidate.genderType === seed.genderType || candidate.genderType === 'all') {
    sim += 0.05;
  }
  sim += 0.05 * computeRatingScore(candidate.avgRating, candidate.reviewCount);

  return {
    score: Math.round(sim * 100),
    reason: `Similar to ${seed.title}`,
  };
};

/**
 * Deduplicate view logs keeping the most recent entry per listing.
 * @param {Array} logs
 * @param {number} maxItems
 * @returns {Array}
 */
const deduplicateViewLogs = (logs = [], maxItems = 10) => {
  const seen = new Set();
  const unique = [];
  for (const log of logs) {
    const listing = log.listing;
    if (!listing || !listing._id) continue;
    const id = String(listing._id);
    if (seen.has(id)) continue;
    seen.add(id);
    unique.push(log);
    if (unique.length >= maxItems) break;
  }
  return unique;
};

/**
 * Retrieve a user's recently viewed active listings.
 * @param {string} userId
 * @param {number} limit
 * @returns {Promise<Array>}
 */
const getRecentlyViewedListings = async (userId, limit = 8) => {
  if (!userId) return [];

  const rawLogs = await ActivityLog.find({
    user: userId,
    action: 'view_listing',
    listing: { $exists: true, $ne: null },
  })
    .sort({ createdAt: -1 })
    .limit(limit * 4)
    .populate({
      path: 'listing',
      select:
        'title slug category price priceUnit deposit address area distanceFromCollege images facilities genderType availableUnits totalUnits verificationStatus avgRating reviewCount views status',
    })
    .lean();

  const uniqueLogs = deduplicateViewLogs(
    rawLogs.filter((l) => l.listing && l.listing.status === 'active'),
    limit
  );

  return uniqueLogs.map((log) => ({
    ...log.listing,
    viewedAt: log.createdAt,
  }));
};

/**
 * Main hybrid recommendation engine entry point.
 * @param {Object} options
 * @param {string|null} options.userId - Authenticated user ID (optional for cold start)
 * @param {number} options.limit - Max number of recommended listings
 * @param {string|null} options.category - Optional category filter
 * @returns {Promise<Object>} { recommendations, becauseYouViewed, isColdStart, meta }
 */
const getRecommendationsForUser = async ({ userId = null, limit = 8, category = null } = {}) => {
  const safeLimit = Math.min(24, Math.max(1, Number(limit) || 8));

  // Load user & personalization signals if authenticated
  let user = null;
  let viewLogs = [];
  let savedListings = [];
  let bookings = [];

  if (userId) {
    [user, viewLogs, bookings] = await Promise.all([
      User.findById(userId)
        .populate({
          path: 'savedListings',
          select: 'category area price facilities genderType status',
        })
        .lean(),
      ActivityLog.find({
        user: userId,
        action: 'view_listing',
        listing: { $exists: true, $ne: null },
      })
        .sort({ createdAt: -1 })
        .limit(30)
        .populate({
          path: 'listing',
          select:
            'title category area price facilities genderType distanceFromCollege images status avgRating reviewCount',
        })
        .lean(),
      Booking.find({ student: userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate({
          path: 'listing',
          select: 'category area price facilities genderType',
        })
        .lean(),
    ]);

    savedListings = (user?.savedListings || []).filter((l) => l && l._id);
  }

  const prefs = user?.preferences || {};
  const hasPreferenceProfile = Boolean(
    user &&
      (prefs.budgetMax ||
        (prefs.preferredTypes && prefs.preferredTypes.length > 0) ||
        (prefs.facilities && prefs.facilities.length > 0) ||
        (prefs.genderPref && prefs.genderPref !== 'any') ||
        (prefs.preferredLocation && prefs.preferredLocation.trim()))
  );

  const uniqueViewLogs = deduplicateViewLogs(
    viewLogs.filter((l) => l.listing && l.listing.status === 'active'),
    10
  );
  const historyProfile = buildUserHistoryProfile(uniqueViewLogs, savedListings, bookings);
  const isColdStart = !user || (!hasPreferenceProfile && !historyProfile.hasSignals);

  // Fetch active candidate listings
  const listingFilter = { status: 'active' };
  if (category) {
    listingFilter.category = category;
  }

  const candidates = await Listing.find(listingFilter)
    .populate('provider', 'name avatar isVerified phone')
    .lean();

  if (candidates.length === 0) {
    return {
      recommendations: [],
      becauseYouViewed: null,
      recentlyViewed: [],
      isColdStart: true,
      meta: { totalCandidates: 0, weights: WEIGHTS },
    };
  }

  // Max views across catalog for popularity normalization in cold start
  const maxViews = Math.max(1, ...candidates.map((c) => Number(c.views) || 0));
  const preferredFacSet = toFacilitySet(prefs.facilities || []);
  const preferredTypesSet = new Set((prefs.preferredTypes || []).map((t) => String(t).toLowerCase()));

  // Score each candidate
  const scored = candidates
    .filter((listing) => {
      // Exclude gender-incompatible listings when user specified a strict gender preference
      if (!isColdStart && !isGenderCompatible(prefs.genderPref, listing.genderType)) {
        return false;
      }
      return true;
    })
    .map((listing) => {
      const budget = computeBudgetScore(listing.price, prefs.budgetMin, prefs.budgetMax);
      const distance = computeDistanceScore(listing, prefs.preferredLocation);
      const { score: facilities, matchedCount } = computeFacilityScore(
        listing.facilities,
        preferredFacSet
      );
      const rating = computeRatingScore(listing.avgRating, listing.reviewCount);
      const verification = computeVerificationScore(listing.verificationStatus);
      const availability = computeAvailabilityScore(listing.availableUnits, listing.totalUnits);
      const { score: history, reason: historyReason } = computeHistoryScore(listing, historyProfile);

      let totalScore;
      let breakdown;

      if (isColdStart) {
        // Cold start: popular verified listings near MITAOE campus
        const popularity = Math.min(1, (Number(listing.views) || 0) / maxViews);
        totalScore =
          (0.28 * distance +
            0.22 * rating +
            0.20 * verification +
            0.18 * popularity +
            0.12 * availability) *
          100;
        breakdown = {
          budget: Math.round(budget * 100),
          distance: Math.round(distance * 100),
          facilities: Math.round(facilities * 100),
          rating: Math.round(rating * 100),
          verification: Math.round(verification * 100),
          availability: Math.round(availability * 100),
          history: Math.round(popularity * 100),
        };
      } else {
        totalScore =
          (WEIGHTS.budget * budget +
            WEIGHTS.distance * distance +
            WEIGHTS.facilities * facilities +
            WEIGHTS.rating * rating +
            WEIGHTS.verification * verification +
            WEIGHTS.availability * availability +
            WEIGHTS.history * history) *
          100;

        // Small preferred-type bonus (+6 pts, capped at 100)
        if (preferredTypesSet.has(String(listing.category).toLowerCase())) {
          totalScore = Math.min(100, totalScore + 6);
        }

        // Lightly penalize already actively booked listings so fresh options surface
        if (historyProfile.activeBookedIds.has(String(listing._id))) {
          totalScore *= 0.6;
        }

        // Strong penalty for sold-out listings
        if (listing.availableUnits <= 0) {
          totalScore *= 0.5;
        }

        breakdown = {
          budget: Math.round(budget * 100),
          distance: Math.round(distance * 100),
          facilities: Math.round(facilities * 100),
          rating: Math.round(rating * 100),
          verification: Math.round(verification * 100),
          availability: Math.round(availability * 100),
          history: Math.round(history * 100),
        };
      }

      const whyRecommended = buildWhyRecommended({
        listing,
        breakdown,
        matchedFacilities: matchedCount,
        preferredTypesSet,
        budgetMax: prefs.budgetMax,
        historyReason,
        isColdStart,
      });

      return {
        ...listing,
        recommendationScore: Math.round(totalScore * 10) / 10,
        scoreBreakdown: breakdown,
        whyRecommended,
        primaryReason: whyRecommended[0],
      };
    })
    .sort((a, b) => b.recommendationScore - a.recommendationScore);

  const recommendations = scored.slice(0, safeLimit);

  // Build "Because you viewed..." section from the most recently viewed active listing
  let becauseYouViewed = null;
  if (uniqueViewLogs.length > 0) {
    const seedListing = uniqueViewLogs[0].listing;
    const seedId = String(seedListing._id);

    const similarItems = candidates
      .filter((c) => {
        if (String(c._id) === seedId) return false;
        if (!isGenderCompatible(prefs.genderPref, c.genderType)) return false;
        return true;
      })
      .map((candidate) => {
        const { score, reason } = computeListingSimilarity(seedListing, candidate);
        return {
          ...candidate,
          similarityScore: score,
          primaryReason: reason,
          whyRecommended: [
            reason,
            candidate.verificationStatus === 'verified' ? 'Verified stay' : null,
            candidate.price && seedListing.price && Math.abs(candidate.price - seedListing.price) <= seedListing.price * 0.25
              ? 'Similar budget'
              : null,
          ].filter(Boolean),
        };
      })
      .sort((a, b) => b.similarityScore - a.similarityScore)
      .slice(0, 4);

    if (similarItems.length > 0) {
      becauseYouViewed = {
        seedListing: {
          _id: seedListing._id,
          title: seedListing.title,
          category: seedListing.category,
          area: seedListing.area,
          price: seedListing.price,
        },
        listings: similarItems,
      };
    }
  }

  return {
    recommendations,
    becauseYouViewed,
    isColdStart,
    meta: {
      totalCandidates: candidates.length,
      evaluatedCount: scored.length,
      hasPreferenceProfile,
      hasHistorySignals: historyProfile.hasSignals,
      viewedCount: uniqueViewLogs.length,
      savedCount: savedListings.length,
      bookingCount: bookings.length,
      weights: WEIGHTS,
    },
  };
};

module.exports = {
  WEIGHTS,
  CAMPUS_DEFAULT,
  getRecommendationsForUser,
  getRecentlyViewedListings,
  computeBudgetScore,
  computeDistanceScore,
  computeFacilityScore,
  computeRatingScore,
  computeVerificationScore,
  computeAvailabilityScore,
  computeListingSimilarity,
  isGenderCompatible,
};
