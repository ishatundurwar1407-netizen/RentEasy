const { SubscriptionPlan, Subscription, Listing } = require('../models');
const ApiError = require('../utils/apiError');

/**
 * Canonical RentEasy subscription plan definitions.
 * maxListings = -1 represents unlimited listings.
 */
const DEFAULT_PLANS = [
  {
    name: 'Free',
    tier: 'free',
    price: 0,
    durationDays: 30,
    maxListings: 1,
    commissionDiscount: 0,
    isFeaturedPlacement: false,
    isActive: true,
    features: [
      '1 Active Listing',
      'Standard Search Placement',
      'In-App Messaging',
      'Standard ₹35 Booking Commission',
    ],
  },
  {
    name: 'Basic',
    tier: 'basic',
    price: 499,
    durationDays: 30,
    maxListings: 5,
    commissionDiscount: 10,
    isFeaturedPlacement: true,
    isActive: true,
    features: [
      'Up to 5 Active Listings',
      '1 Featured Listing Boost',
      'Boosted Search Ranking & Tag',
      'Reduced ₹25 Booking Commission',
      'WhatsApp Direct Leads',
    ],
  },
  {
    name: 'Premium',
    tier: 'premium',
    price: 999,
    durationDays: 30,
    maxListings: -1,
    commissionDiscount: 35,
    isFeaturedPlacement: true,
    isActive: true,
    features: [
      'Unlimited Active Listings',
      'Featured Placement on All Listings',
      'Top Search Ranking & "Featured" Tag',
      'Full Earnings & Booking Analytics',
      'Zero Booking Commission',
      'Priority Verification Review',
    ],
  },
];

const TIER_ORDER = { free: 0, basic: 1, premium: 2 };

/**
 * Checks whether Razorpay keys are placeholders or missing (MOCK payment mode).
 * @returns {boolean}
 */
const isMockPaymentMode = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const lower = keyId.toLowerCase();
  return (
    !keyId ||
    lower.includes('placeholder') ||
    lower.includes('mock') ||
    lower.includes('your_')
  );
};

/**
 * Ensures Free, Basic, and Premium plans exist with up-to-date limits and features.
 * @returns {Promise<Array<Object>>} Ordered subscription plans
 */
const ensureDefaultPlans = async () => {
  const existing = await SubscriptionPlan.find({ tier: { $in: ['free', 'basic', 'premium'] } });
  const existingByTier = new Map(existing.map((p) => [p.tier, p]));

  for (const planDef of DEFAULT_PLANS) {
    const found = existingByTier.get(planDef.tier);
    if (!found) {
      await SubscriptionPlan.create(planDef);
    } else if (
      found.name !== planDef.name ||
      found.price !== planDef.price ||
      found.durationDays !== planDef.durationDays ||
      found.maxListings !== planDef.maxListings ||
      found.commissionDiscount !== planDef.commissionDiscount ||
      found.isFeaturedPlacement !== planDef.isFeaturedPlacement ||
      found.isActive !== true ||
      JSON.stringify(found.features || []) !== JSON.stringify(planDef.features)
    ) {
      found.name = planDef.name;
      found.price = planDef.price;
      found.durationDays = planDef.durationDays;
      found.maxListings = planDef.maxListings;
      found.commissionDiscount = planDef.commissionDiscount;
      found.isFeaturedPlacement = planDef.isFeaturedPlacement;
      found.features = planDef.features;
      found.isActive = true;
      await found.save();
    }
  }

  const plans = await SubscriptionPlan.find({ isActive: true });
  return plans.sort((a, b) => (TIER_ORDER[a.tier] ?? 99) - (TIER_ORDER[b.tier] ?? 99));
};

/**
 * Resolves a provider's active Subscription document (single source of truth).
 * Auto-expires any stale `status: 'active'` records whose `endDate <= now`.
 * Also returns the most recently expired paid subscription so callers can distinguish
 * a lapsed paid plan from a provider who never subscribed.
 * @param {string} providerId
 * @param {Array<Object>} plans
 * @returns {Promise<{activeSub: Object|null, effectivePlan: Object, isFallback: boolean, isExpired: boolean, lastExpiredSub: Object|null}>}
 */
const resolveActiveSubscription = async (providerId, plans) => {
  const freePlan = plans.find((p) => p.tier === 'free') || DEFAULT_PLANS[0];
  const now = new Date();

  // First auto-expire any stale active subscriptions
  await Subscription.updateMany(
    { provider: providerId, status: 'active', endDate: { $lte: now } },
    { $set: { status: 'expired' } }
  );

  const activeSub = await Subscription.findOne({
    provider: providerId,
    status: 'active',
    endDate: { $gt: now },
  })
    .sort({ createdAt: -1 })
    .populate('plan');

  if (activeSub) {
    const effectivePlan =
      activeSub.plan || plans.find((p) => p.tier === activeSub.tier) || freePlan;
    return {
      activeSub,
      effectivePlan,
      isFallback: false,
      isExpired: false,
      lastExpiredSub: null,
    };
  }

  // Check if a prior paid subscription expired
  const lastExpiredSub = await Subscription.findOne({
    provider: providerId,
    status: 'expired',
    tier: { $in: ['basic', 'premium'] },
  }).sort({ endDate: -1, updatedAt: -1 });

  return {
    activeSub: null,
    effectivePlan: freePlan,
    isFallback: true,
    isExpired: Boolean(lastExpiredSub),
    lastExpiredSub,
  };
};

/**
 * Returns the provider's active subscription, effective plan, and listing quota usage.
 * Falls back to the Free tier when no active paid subscription exists, while flagging
 * `isFallback` and `isExpired` so callers and UI never silently mask an expired plan.
 * @param {string} providerId
 * @returns {Promise<Object>}
 */
const getProviderSubscriptionSummary = async (providerId) => {
  const plans = await ensureDefaultPlans();
  const { activeSub, effectivePlan, isFallback, isExpired, lastExpiredSub } =
    await resolveActiveSubscription(providerId, plans);

  const effectiveTier = effectivePlan?.tier || 'free';
  const maxListings = effectivePlan?.maxListings ?? 1;
  const isUnlimited = maxListings === -1 || maxListings >= 9999;

  const [activeListingsCount, totalListingsCount, boostedCount] = await Promise.all([
    Listing.countDocuments({ provider: providerId, status: 'active' }),
    Listing.countDocuments({ provider: providerId, status: { $ne: 'archived' } }),
    Listing.countDocuments({ provider: providerId, status: 'active', isFeatured: true }),
  ]);

  const maxBoosts = effectiveTier === 'premium' ? -1 : effectiveTier === 'basic' ? 1 : 0;

  return {
    subscription: activeSub
      ? {
          _id: activeSub._id,
          tier: effectiveTier,
          status: activeSub.status,
          startDate: activeSub.startDate,
          endDate: activeSub.endDate,
          amountPaid: activeSub.amountPaid,
          paymentId: activeSub.paymentId,
        }
      : {
          _id: null,
          tier: 'free',
          status: isExpired ? 'expired' : 'active',
          startDate: null,
          endDate: lastExpiredSub?.endDate || null,
          amountPaid: 0,
          paymentId: '',
        },
    plan: effectivePlan,
    tier: effectiveTier,
    isFallback,
    isExpired,
    previousTier: lastExpiredSub?.tier || null,
    expiredAt: lastExpiredSub?.endDate || null,
    activeListingsCount,
    totalListingsCount,
    maxListings,
    isUnlimited,
    remainingSlots: isUnlimited ? null : Math.max(0, maxListings - activeListingsCount),
    maxBoosts,
    boostedCount,
    hasAnalytics: effectiveTier === 'premium',
    isMockPayment: isMockPaymentMode(),
  };
};

/**
 * Throws 403 ApiError when provider has hit their subscription plan's active listing limit.
 * Reads from the exact same `getProviderSubscriptionSummary` source of truth as `/subscriptions/me`.
 * @param {string} providerId
 * @param {Object} [options]
 * @param {string} [options.excludeListingId] - Exclude a listing ID when reactivating it
 */
const enforceListingLimit = async (providerId, { excludeListingId = null } = {}) => {
  const summary = await getProviderSubscriptionSummary(providerId);
  if (summary.isUnlimited) return summary;

  const countQuery = {
    provider: providerId,
    status: 'active',
  };
  if (excludeListingId) {
    countQuery._id = { $ne: excludeListingId };
  }

  const currentActive = await Listing.countDocuments(countQuery);

  if (currentActive >= summary.maxListings) {
    const planName = summary.plan?.name || summary.tier;
    const expiryNote = summary.isExpired && summary.previousTier
      ? ` (your previous ${summary.previousTier} plan expired)`
      : '';
    throw new ApiError(
      403,
      `Plan limit reached: your ${planName} plan${expiryNote} allows up to ${summary.maxListings} active listing${
        summary.maxListings === 1 ? '' : 's'
      } (currently ${currentActive} active). Pause existing listings or upgrade your subscription to publish more.`
    );
  }

  return summary;
};

/**
 * Syncs `isFeatured` flags across a provider's listings whenever their plan changes.
 * - Free: clears featured flags
 * - Basic: preserves up to 1 featured listing (auto-boosts newest active if none)
 * - Premium: features all active listings
 * @param {string} providerId
 * @param {'free'|'basic'|'premium'} tier
 */
const syncFeaturedFlagsForTier = async (providerId, tier) => {
  if (tier === 'premium') {
    await Listing.updateMany(
      { provider: providerId, status: 'active' },
      { $set: { isFeatured: true } }
    );
    return;
  }

  if (tier === 'free') {
    await Listing.updateMany(
      { provider: providerId },
      { $set: { isFeatured: false } }
    );
    return;
  }

  if (tier === 'basic') {
    const featured = await Listing.find({
      provider: providerId,
      status: 'active',
      isFeatured: true,
    }).sort({ updatedAt: -1 });

    if (featured.length > 1) {
      const keepId = featured[0]._id;
      await Listing.updateMany(
        { provider: providerId, _id: { $ne: keepId } },
        { $set: { isFeatured: false } }
      );
    } else if (featured.length === 0) {
      const latestActive = await Listing.findOne({
        provider: providerId,
        status: 'active',
      }).sort({ createdAt: -1 });
      if (latestActive) {
        latestActive.isFeatured = true;
        await latestActive.save();
      }
    }
  }
};

module.exports = {
  DEFAULT_PLANS,
  isMockPaymentMode,
  ensureDefaultPlans,
  getProviderSubscriptionSummary,
  enforceListingLimit,
  syncFeaturedFlagsForTier,
};
