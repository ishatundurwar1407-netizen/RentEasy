const { Booking, Listing } = require('../models');
const ApiResponse = require('../utils/apiResponse');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Create a reservation request
 * @route   POST /api/v1/bookings
 * @access  Private (Student)
 */
const createBooking = asyncHandler(async (req, res, next) => {
  const { listingId, checkInDate, duration = 1, tokenAmount = 1000, occupancyPreference = '' } = req.body;
  const studentId = req.user.id;

  if (!listingId || !checkInDate) {
    return next(new ApiError(400, 'Listing ID and check-in date are required.'));
  }

  const listing = await Listing.findById(listingId);
  if (!listing) {
    return next(new ApiError(404, 'The target listing was not found.'));
  }

  if (listing.availableUnits <= 0) {
    return next(new ApiError(400, 'This property is fully booked for the requested period.'));
  }

  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const bookingCode = `RE-${new Date().getFullYear()}-${randomNum}`;

  const booking = await Booking.create({
    student: studentId,
    listing: listingId,
    provider: listing.provider,
    bookingCode,
    checkInDate: new Date(checkInDate),
    duration: Number(duration) || 1,
    tokenAmount: Number(tokenAmount) || 1000,
    commissionAmount: 35, // RentEasy platform fee
    status: 'completed', // In test/demo mode, complete the booking so student can test review immediately!
    paymentId: `pay_test_${Date.now()}`,
    notes: occupancyPreference,
  });

  // Decrement available units if vacancies remain
  if (listing.availableUnits > 0) {
    listing.availableUnits = Math.max(0, listing.availableUnits - 1);
    await listing.save();
  }

  const populatedBooking = await Booking.findById(booking._id)
    .populate('listing', 'title category address price images')
    .populate('provider', 'name phone email');

  return ApiResponse.created(
    res,
    { booking: populatedBooking },
    'Bed reservation created successfully with token advance.'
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
    .populate('listing', 'title category address price images verificationStatus avgRating')
    .populate('provider', 'name phone email');

  return ApiResponse.success(res, { bookings }, 'My bookings retrieved successfully.');
});

/**
 * @desc    Get provider's incoming booking requests
 * @route   GET /api/v1/bookings/provider-requests
 * @access  Private (Provider)
 */
const getProviderBookings = asyncHandler(async (req, res, next) => {
  const bookings = await Booking.find({ provider: req.user.id })
    .sort({ createdAt: -1 })
    .populate('listing', 'title category address price')
    .populate('student', 'name email phone avatar college');

  return ApiResponse.success(res, { bookings }, 'Provider bookings retrieved successfully.');
});

/**
 * @desc    Update booking status (Approve, Reject, Complete, Cancel)
 * @route   PATCH /api/v1/bookings/:id/status
 * @access  Private (Provider or Admin)
 */
const updateBookingStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body;

  const validStatuses = ['approved', 'rejected', 'paid', 'completed', 'cancelled'];
  if (!validStatuses.includes(status)) {
    return next(new ApiError(400, `Invalid status. Must be one of: ${validStatuses.join(', ')}`));
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    return next(new ApiError(404, 'Booking not found.'));
  }

  const isProvider = booking.provider.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isProvider && !isAdmin) {
    return next(new ApiError(403, 'Unauthorized to update this booking.'));
  }

  booking.status = status;
  await booking.save();

  return ApiResponse.success(res, { booking }, `Booking status updated to ${status}.`);
});

module.exports = {
  createBooking,
  getMyBookings,
  getProviderBookings,
  updateBookingStatus,
};
