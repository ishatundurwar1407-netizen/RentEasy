const crypto = require('crypto');
const Razorpay = require('razorpay');
const { Booking, Listing, User, ActivityLog } = require('../models');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../middleware/asyncHandler');
const notify = require('../utils/notify');
const { invalidateListingCache } = require('../utils/cache');
const { getPlatformCommission } = require('../services/subscription.service');

// Helper to determine if running in Mock Payment Mode
const isMockPaymentMode = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  return !keyId || keyId.includes('placeholder') || keyId.includes('mock');
};

/**
 * @desc    Create a reservation request (Student)
 * @route   POST /api/v1/bookings
 * @access  Private (Student)
 */
const createBooking = asyncHandler(async (req, res, next) => {
  const { listingId, checkInDate, duration = 1, tokenAmount = 1000, notes = '' } = req.body;
  const studentId = req.user.id;

  if (!listingId || !checkInDate) {
    return next(new ApiError(400, 'Listing ID and check-in date are required.'));
  }

  const listing = await Listing.findById(listingId).populate('provider', 'name email phone');
  if (!listing) {
    return next(new ApiError(404, 'The target listing was not found.'));
  }

  if (listing.availableUnits <= 0) {
    return next(new ApiError(400, 'This property is fully booked for the requested period.'));
  }

  // Prevent duplicate active booking for the same student & listing
  const existingActive = await Booking.findOne({
    student: studentId,
    listing: listingId,
    status: { $in: ['requested', 'approved', 'paid'] },
  });

  if (existingActive) {
    return next(
      new ApiError(
        400,
        `You already have an active booking (${existingActive.bookingCode}) with status "${existingActive.status}".`
      )
    );
  }

  const commissionAmount = await getPlatformCommission(); // Dynamic platform commission (INR 20-50)

  const parsedTokenAmount = Number(tokenAmount);
  const parsedDuration = Number(duration);
  if (!Number.isFinite(parsedTokenAmount) || parsedTokenAmount < 100 || parsedTokenAmount > 50000) {
    return next(new ApiError(400, 'Token advance amount must be between ₹100 and ₹50,000.'));
  }
  if (!Number.isFinite(parsedDuration) || parsedDuration < 1 || parsedDuration > 36) {
    return next(new ApiError(400, 'Stay duration must be between 1 and 36 units.'));
  }

  const booking = await Booking.create({
    student: studentId,
    listing: listingId,
    provider: listing.provider._id || listing.provider,
    checkInDate: new Date(checkInDate),
    duration: Math.round(parsedDuration),
    tokenAmount: Math.round(parsedTokenAmount),
    commissionAmount,
    status: 'requested',
    notes,
  });

  // Populate booking details
  const populatedBooking = await Booking.findById(booking._id)
    .populate('listing', 'title category address price deposit images genderType')
    .populate('provider', 'name phone email')
    .populate('student', 'name email phone college');

  // Log booking intent for recommendation personalization
  ActivityLog.create({
    user: studentId,
    action: 'initiate_booking',
    listing: listing._id,
    metadata: { category: listing.category, price: listing.price, area: listing.area },
  }).catch(() => {});

  // Real-time notification and email to Provider
  const io = req.app.get('io');
  await notify({
    recipientId: listing.provider._id || listing.provider,
    senderId: studentId,
    type: 'booking_request',
    title: 'New Booking Request',
    message: `${req.user.name} submitted a reservation request for "${listing.title}" (Move-in: ${new Date(
      checkInDate
    ).toLocaleDateString()}).`,
    link: '/provider/bookings',
    io,
  });

  return ApiResponse.created(
    res,
    { booking: populatedBooking },
    'Reservation request submitted successfully. Awaiting host approval.'
  );
});

/**
 * @desc    Get authenticated student's bookings
 * @route   GET /api/v1/bookings/my-bookings
 * @access  Private (Student)
 */
const getMyBookings = asyncHandler(async (req, res, next) => {
  const bookings = await Booking.find({ student: req.user.id })
    .sort({ createdAt: -1 })
    .populate('listing', 'title category address price deposit images verificationStatus avgRating genderType')
    .populate('provider', 'name phone email');

  return ApiResponse.success(res, { bookings }, 'My bookings retrieved successfully.');
});

/**
 * @desc    Get provider's incoming booking requests (Admin sees all)
 * @route   GET /api/v1/bookings/provider-requests
 * @access  Private (Provider, Admin)
 */
const getProviderBookings = asyncHandler(async (req, res, next) => {
  const filter = req.user.role === 'admin' ? {} : { provider: req.user.id };
  const bookings = await Booking.find(filter)
    .sort({ createdAt: -1 })
    .populate('listing', 'title category address area price deposit images genderType availableUnits')
    .populate('student', 'name email phone avatar college')
    .populate('provider', 'name email phone');

  return ApiResponse.success(res, { bookings }, 'Provider bookings retrieved successfully.');
});

/**
 * @desc    Get single booking by ID
 * @route   GET /api/v1/bookings/:id
 * @access  Private
 */
const getBookingById = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('listing', 'title category address price deposit images genderType rules facilities')
    .populate('provider', 'name phone email avatar')
    .populate('student', 'name email phone college avatar');

  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  const isStudent = booking.student._id.toString() === req.user.id;
  const isProvider = booking.provider._id.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isStudent && !isProvider && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized to view this booking.'));
  }

  return ApiResponse.success(res, { booking }, 'Booking details retrieved.');
});

/**
 * @desc    Provider approves or rejects booking request
 * @route   PATCH /api/v1/bookings/:id/status
 * @access  Private (Provider or Admin)
 */
const updateBookingStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, rejectionReason = '' } = req.body;

  const validStatuses = ['approved', 'rejected', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return next(new ApiError(400, `Invalid status. Must be one of: ${validStatuses.join(', ')}`));
  }

  const booking = await Booking.findById(id).populate('listing', 'title');
  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  const isProvider = booking.provider.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isProvider && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized to update this booking.'));
  }

  const oldStatus = booking.status;
  booking.status = status;
  if (rejectionReason) {
    booking.rejectionReason = rejectionReason;
  }
  await booking.save();

  const io = req.app.get('io');

  // Notify student on approval or rejection
  if (status === 'approved') {
    await notify({
      recipientId: booking.student,
      senderId: req.user.id,
      type: 'booking_approved',
      title: 'Booking Approved! Pay Token Advance',
      message: `Your booking for "${booking.listing.title}" was approved by the host! Please pay the ₹${booking.tokenAmount} token advance to confirm your room.`,
      link: '/dashboard?tab=bookings',
      io,
    });
  } else if (status === 'rejected') {
    await notify({
      recipientId: booking.student,
      senderId: req.user.id,
      type: 'booking_rejected',
      title: 'Booking Request Declined',
      message: `Your reservation request for "${booking.listing.title}" was declined. Reason: ${rejectionReason || 'No vacant slots left.'}`,
      link: '/listings',
      io,
    });
  }

  return ApiResponse.success(res, { booking }, `Booking status updated from ${oldStatus} to ${status}.`);
});

/**
 * @desc    Initiate Razorpay order for token advance (supports Mock Payment Mode)
 * @route   POST /api/v1/bookings/:id/create-payment-order
 * @access  Private (Student)
 */
const createPaymentOrder = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id).populate('listing', 'title price');

  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  if (booking.student.toString() !== req.user.id) {
    return next(new ApiError(403, 'Unauthorized. Only the reserving student can initiate payment.'));
  }

  if (booking.status === 'paid' || booking.status === 'completed') {
    return next(new ApiError(400, 'This booking has already been paid and confirmed.'));
  }

  if (booking.status === 'rejected' || booking.status === 'cancelled') {
    return next(new ApiError(400, `Cannot pay for a ${booking.status} booking.`));
  }

  const amountInPaise = booking.tokenAmount * 100;
  const isMock = isMockPaymentMode();

  if (isMock) {
    // Return mock order for instant local & testing simulation
    const mockOrderId = `order_mock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    booking.paymentDetails.razorpayOrderId = mockOrderId;
    await booking.save();

    return ApiResponse.success(
      res,
      {
        isMock: true,
        orderId: mockOrderId,
        amount: amountInPaise,
        currency: 'INR',
        keyId: 'rzp_test_mock_mode',
        bookingCode: booking.bookingCode,
        tokenAmount: booking.tokenAmount,
        commissionAmount: booking.commissionAmount,
        notes: {
          title: `Token Advance for ${booking.listing.title}`,
          envNotice: 'MOCK PAYMENT MODE ACTIVE (Test Environment)',
        },
      },
      'Mock Razorpay payment order generated for test simulation.'
    );
  }

  // Real Razorpay client execution
  try {
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: booking.bookingCode,
      notes: {
        bookingId: booking._id.toString(),
        listingTitle: booking.listing.title,
      },
    };

    const order = await razorpay.orders.create(options);
    booking.paymentDetails.razorpayOrderId = order.id;
    await booking.save();

    return ApiResponse.success(
      res,
      {
        isMock: false,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        bookingCode: booking.bookingCode,
        tokenAmount: booking.tokenAmount,
        commissionAmount: booking.commissionAmount,
      },
      'Razorpay order created successfully.'
    );
  } catch (err) {
    console.error('Razorpay Order Error:', err);
    return next(new ApiError(500, `Failed to initialize payment gateway: ${err.message}`));
  }
});

/**
 * @desc    Verify Razorpay payment signature & confirm booking with atomic inventory decrement
 * @route   POST /api/v1/bookings/:id/verify-payment
 * @access  Private (Student)
 */
const verifyPayment = asyncHandler(async (req, res, next) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature, isMock } = req.body;
  const booking = await Booking.findById(req.params.id).populate('listing', 'title availableUnits provider');

  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  if (booking.student.toString() !== req.user.id) {
    return next(new ApiError(403, 'Unauthorized.'));
  }

  if (booking.status === 'paid' || booking.status === 'completed') {
    return next(new ApiError(400, 'This booking has already been paid and confirmed.'));
  }

  if (booking.status === 'rejected' || booking.status === 'cancelled') {
    return next(new ApiError(400, `Cannot verify payment for a ${booking.status} booking.`));
  }

  // Never trust client-supplied isMock flag; only server configuration enables mock payments.
  const mockActive = isMockPaymentMode();

  if (mockActive) {
    // Validate mock payment
    const paymentId = razorpayPaymentId || `pay_mock_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    booking.paymentId = paymentId;
    booking.paymentDetails = {
      razorpayOrderId: razorpayOrderId || booking.paymentDetails.razorpayOrderId || `order_mock_${Date.now()}`,
      razorpayPaymentId: paymentId,
      razorpaySignature: razorpaySignature || 'sig_mock_verified',
      paymentStatus: 'captured',
      paidAt: new Date(),
    };
  } else {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return next(new ApiError(400, 'Missing Razorpay payment verification fields.'));
    }
    // Real HMAC verification with timing-safe comparison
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
      return next(new ApiError(400, 'Invalid payment signature. Payment verification failed.'));
    }

    booking.paymentId = razorpayPaymentId;
    booking.paymentDetails = {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      paymentStatus: 'captured',
      paidAt: new Date(),
    };
  }

  // Update booking status while preserving dynamic platform commission set at creation
  booking.status = 'paid';
  if (booking.commissionAmount === undefined || booking.commissionAmount === null) {
    booking.commissionAmount = await getPlatformCommission();
  }
  await booking.save();

  // Atomically decrement available units on listing
  const updatedListing = await Listing.findOneAndUpdate(
    { _id: booking.listing._id, availableUnits: { $gt: 0 } },
    { $inc: { availableUnits: -1 } },
    { new: true }
  );
  invalidateListingCache();

  const io = req.app.get('io');
  if (io && updatedListing) {
    // Broadcast live inventory update to all connected clients
    io.emit('listing_availability_updated', {
      listingId: updatedListing._id,
      availableUnits: updatedListing.availableUnits,
    });
  }

  // Notify student and provider
  await notify({
    recipientId: booking.student,
    type: 'booking_paid',
    title: 'Payment Received - Room Confirmed!',
    message: `Token advance of ₹${booking.tokenAmount} paid for "${booking.listing.title}". Your booking code is ${booking.bookingCode}.`,
    link: '/student/dashboard',
    io,
  });

  await notify({
    recipientId: booking.provider,
    senderId: booking.student,
    type: 'booking_paid',
    title: 'Student Token Advance Confirmed!',
    message: `Student paid ₹${booking.tokenAmount} advance for "${booking.listing.title}". Bed is secured. Booking code: ${booking.bookingCode}.`,
    link: '/provider/bookings',
    io,
  });

  return ApiResponse.success(
    res,
    {
      booking,
      receiptNumber: booking.bookingCode,
      paidAmount: booking.tokenAmount,
      commissionAmount: booking.commissionAmount,
      availableUnitsLeft: updatedListing ? updatedListing.availableUnits : 0,
    },
    'Payment verified successfully. Bed reserved and confirmed!'
  );
});

/**
 * @desc    Cancel booking & handle refund / inventory restore
 * @route   POST /api/v1/bookings/:id/cancel
 * @access  Private (Student, Provider, Admin)
 */
const cancelBooking = asyncHandler(async (req, res, next) => {
  const { reason = 'Cancelled by user' } = req.body;
  const booking = await Booking.findById(req.params.id).populate('listing', 'title availableUnits');

  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  const isStudent = booking.student.toString() === req.user.id;
  const isProvider = booking.provider.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isStudent && !isProvider && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized to cancel this booking.'));
  }

  if (booking.status === 'cancelled') {
    return next(new ApiError(400, 'Booking is already cancelled.'));
  }

  const wasPaid = booking.status === 'paid' || booking.status === 'completed';

  booking.status = 'cancelled';
  booking.cancellationReason = reason;

  let refundDetails = null;

  if (wasPaid) {
    // Process refund: token advance minus processing fee (or full refund in demo)
    booking.paymentDetails.paymentStatus = 'refunded';
    refundDetails = {
      refundAmount: booking.tokenAmount,
      refundId: `rfnd_mock_${Date.now()}`,
      refundStatus: 'processed',
      policy: 'Full refund applicable under standard cancellation policy.',
    };

    // Atomically increment inventory back
    await Listing.updateOne(
      { _id: booking.listing._id },
      { $inc: { availableUnits: 1 } }
    );
    invalidateListingCache();

    const io = req.app.get('io');
    if (io) {
      const listing = await Listing.findById(booking.listing._id).select('availableUnits');
      if (listing) {
        io.emit('listing_availability_updated', {
          listingId: listing._id,
          availableUnits: listing.availableUnits,
        });
      }
    }
  }

  await booking.save();

  // Notify other party
  const io = req.app.get('io');
  const targetRecipient = isStudent ? booking.provider : booking.student;

  await notify({
    recipientId: targetRecipient,
    senderId: req.user.id,
    type: 'booking_cancelled',
    title: 'Booking Cancelled',
    message: `Booking ${booking.bookingCode} for "${booking.listing.title}" was cancelled. Reason: ${reason}`,
    link: isStudent ? '/provider/bookings' : '/dashboard?tab=bookings',
    io,
  });

  return ApiResponse.success(
    res,
    { booking, refundDetails },
    'Booking successfully cancelled.'
  );
});

/**
 * @desc    Get printable / PDF receipt data for confirmed booking
 * @route   GET /api/v1/bookings/:id/receipt
 * @access  Private (Student, Provider, Admin)
 */
const getBookingReceipt = asyncHandler(async (req, res, next) => {
  const booking = await Booking.findById(req.params.id)
    .populate('listing', 'title category address price deposit images genderType')
    .populate('provider', 'name phone email')
    .populate('student', 'name email phone college');

  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  const isStudent = booking.student._id.toString() === req.user.id;
  const isProvider = booking.provider._id.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isStudent && !isProvider && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized to view receipt.'));
  }

  const monthlyRent = Number(booking.listing.price) || 0;
  const deposit = Number(booking.listing.deposit) || monthlyRent * 1.5;
  const balanceDueAtCheckIn = Math.max(0, monthlyRent + deposit - booking.tokenAmount);

  const receipt = {
    receiptNumber: `REC-${booking.bookingCode}`,
    bookingCode: booking.bookingCode,
    issueDate: new Date(),
    status: booking.status,
    paymentStatus: booking.paymentDetails?.paymentStatus || 'unpaid',
    transactionId: booking.paymentId || booking.paymentDetails?.razorpayPaymentId || 'N/A',
    student: {
      name: booking.student.name,
      email: booking.student.email,
      phone: booking.student.phone,
      college: booking.student.college,
    },
    property: {
      title: booking.listing.title,
      category: booking.listing.category,
      address: booking.listing.address,
      genderType: booking.listing.genderType,
    },
    host: {
      name: booking.provider.name,
      phone: booking.provider.phone,
      email: booking.provider.email,
    },
    stayDetails: {
      checkInDate: booking.checkInDate,
      durationMonths: booking.duration,
    },
    financialBreakdown: {
      monthlyRent,
      securityDeposit: deposit,
      tokenAdvancePaid: booking.tokenAmount,
      platformFee: booking.commissionAmount,
      balanceDueAtCheckIn,
    },
    verifiedStamp: {
      issuer: 'RentEasy Platform (MITAOE Campus / Alandi)',
      timestamp: booking.paymentDetails?.paidAt || booking.updatedAt,
      isAuthentic: true,
    },
  };

  return ApiResponse.success(res, { receipt }, 'Receipt generated successfully.');
});

/**
 * @desc    Get platform revenue & commission analytics (Admin / Provider summary)
 * @route   GET /api/v1/bookings/analytics/revenue
 * @access  Private (Admin or Provider)
 */
const getRevenueAnalytics = asyncHandler(async (req, res, next) => {
  const matchFilter = {};
  if (req.user.role === 'provider') {
    matchFilter.provider = req.user._id;
  }

  const [stats] = await Booking.aggregate([
    { $match: { ...matchFilter, status: { $in: ['paid', 'completed'] } } },
    {
      $group: {
        _id: null,
        totalBookings: { $sum: 1 },
        totalTokenVolume: { $sum: '$tokenAmount' },
        totalPlatformCommission: { $sum: '$commissionAmount' },
      },
    },
  ]);

  return ApiResponse.success(
    res,
    {
      analytics: stats || {
        totalBookings: 0,
        totalTokenVolume: 0,
        totalPlatformCommission: 0,
      },
    },
    'Revenue analytics fetched successfully.'
  );
});

module.exports = {
  createBooking,
  getMyBookings,
  getProviderBookings,
  getBookingById,
  updateBookingStatus,
  createPaymentOrder,
  verifyPayment,
  cancelBooking,
  getBookingReceipt,
  getRevenueAnalytics,
};
