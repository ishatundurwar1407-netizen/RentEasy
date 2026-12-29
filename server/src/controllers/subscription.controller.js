const crypto = require('crypto');
const Razorpay = require('razorpay');
const { Subscription, SubscriptionPlan } = require('../models');
const asyncHandler = require('../middleware/asyncHandler');
const ApiError = require('../utils/apiError');
const ApiResponse = require('../utils/apiResponse');
const {
  isMockPaymentMode,
  ensureDefaultPlans,
  getProviderSubscriptionSummary,
  syncFeaturedFlagsForTier,
} = require('../services/subscription.service');

/**
 * @desc    List all active provider subscription plans (Free, Basic, Premium)
 * @route   GET /api/v1/subscriptions/plans
 * @access  Public
 */
const getPlans = asyncHandler(async (req, res) => {
  const plans = await ensureDefaultPlans();
  return ApiResponse.success(
    res,
    {
      plans,
      isMockPayment: isMockPaymentMode(),
    },
    'Subscription plans retrieved successfully.'
  );
});

/**
 * @desc    Get current authenticated provider's subscription & listing quota
 * @route   GET /api/v1/subscriptions/me
 * @access  Private (Provider)
 */
const getMySubscription = asyncHandler(async (req, res) => {
  const summary = await getProviderSubscriptionSummary(req.user.id);
  return ApiResponse.success(res, summary, 'Provider subscription retrieved successfully.');
});

/**
 * @desc    Switch provider back to Free plan (cancels active paid subscription)
 * @route   POST /api/v1/subscriptions/switch-free
 * @access  Private (Provider)
 */
const switchToFreePlan = asyncHandler(async (req, res) => {
  await ensureDefaultPlans();
  await Subscription.updateMany(
    { provider: req.user.id, status: 'active' },
    { $set: { status: 'cancelled' } }
  );
  await syncFeaturedFlagsForTier(req.user.id, 'free');

  const summary = await getProviderSubscriptionSummary(req.user.id);
  return ApiResponse.success(
    res,
    summary,
    'Switched to Free plan. Paid featured boosts have been turned off.'
  );
});

/**
 * @desc    Create Razorpay order (or MOCK order) for upgrading subscription tier
 * @route   POST /api/v1/subscriptions/create-order
 * @access  Private (Provider)
 */
const createSubscriptionOrder = asyncHandler(async (req, res, next) => {
  const { tier } = req.body;
  if (!['basic', 'premium'].includes(tier)) {
    return next(new ApiError(400, 'Please choose a valid paid plan tier: basic or premium.'));
  }

  await ensureDefaultPlans();
  const plan = await SubscriptionPlan.findOne({ tier, isActive: true });
  if (!plan) {
    return next(new ApiError(404, `Subscription plan "${tier}" not found.`));
  }

  const amountInPaise = plan.price * 100;
  const mockActive = isMockPaymentMode();

  if (mockActive) {
    const orderId = `sub_order_mock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    return ApiResponse.success(
      res,
      {
        isMock: true,
        orderId,
        amount: amountInPaise,
        currency: 'INR',
        keyId: 'rzp_test_mock_mode',
        plan: {
          _id: plan._id,
          name: plan.name,
          tier: plan.tier,
          price: plan.price,
          durationDays: plan.durationDays,
        },
        envNotice: 'MOCK PAYMENT MODE ACTIVE (Razorpay keys are placeholders)',
      },
      'Mock subscription order created successfully.'
    );
  }

  try {
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `sub_${tier}_${Date.now()}`,
      notes: {
        providerId: req.user.id.toString(),
        tier,
      },
    });

    return ApiResponse.success(
      res,
      {
        isMock: false,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        plan: {
          _id: plan._id,
          name: plan.name,
          tier: plan.tier,
          price: plan.price,
          durationDays: plan.durationDays,
        },
      },
      'Subscription payment order created successfully.'
    );
  } catch (err) {
    return next(new ApiError(500, `Failed to initialize payment gateway: ${err.message}`));
  }
});

/**
 * @desc    Verify subscription payment signature (or mock payment) & activate tier
 * @route   POST /api/v1/subscriptions/verify-payment
 * @access  Private (Provider)
 */
const verifySubscriptionPayment = asyncHandler(async (req, res, next) => {
  const { tier, razorpayOrderId, razorpayPaymentId, razorpaySignature, isMock } = req.body;

  if (!['basic', 'premium'].includes(tier)) {
    return next(new ApiError(400, 'Invalid subscription tier.'));
  }

  await ensureDefaultPlans();
  const plan = await SubscriptionPlan.findOne({ tier, isActive: true });
  if (!plan) {
    return next(new ApiError(404, 'Subscription plan not found.'));
  }

  // Never allow client-supplied isMock flag to bypass payment verification
  const mockActive = isMockPaymentMode();
  let finalPaymentId = razorpayPaymentId;

  if (mockActive) {
    finalPaymentId = finalPaymentId || `sub_pay_mock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
  } else {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return next(new ApiError(400, 'Missing Razorpay payment verification fields.'));
    }
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const providedBuf = Buffer.from(String(razorpaySignature), 'utf8');
    const signaturesMatch =
      expectedBuf.length === providedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, providedBuf);

    if (!signaturesMatch) {
      return next(new ApiError(400, 'Invalid payment signature. Subscription activation aborted.'));
    }
  }

  // Cancel any previous active subscriptions replaced by this upgrade
  await Subscription.updateMany(
    { provider: req.user.id, status: 'active' },
    { $set: { status: 'cancelled' } }
  );

  const startDate = new Date();
  const endDate = new Date(startDate.getTime() + (plan.durationDays || 30) * 24 * 60 * 60 * 1000);

  await Subscription.create({
    provider: req.user.id,
    plan: plan._id,
    tier: plan.tier,
    startDate,
    endDate,
    status: 'active',
    paymentId: finalPaymentId,
    amountPaid: plan.price,
  });

  // Apply featured placement rules to provider's existing listings
  await syncFeaturedFlagsForTier(req.user.id, plan.tier);

  const summary = await getProviderSubscriptionSummary(req.user.id);
  return ApiResponse.success(
    res,
    {
      ...summary,
      isMock: mockActive,
    },
    `Upgraded to ${plan.name} plan successfully!`
  );
});

module.exports = {
  getPlans,
  getMySubscription,
  switchToFreePlan,
  createSubscriptionOrder,
  verifySubscriptionPayment,
};
