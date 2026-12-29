const express = require('express');
const {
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
} = require('../controllers/booking.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect); // All booking routes require authentication

router.post('/', authorize('student'), createBooking);
router.get('/my-bookings', authorize('student'), getMyBookings);
router.get('/provider-requests', authorize('provider', 'admin'), getProviderBookings);
router.get('/analytics/revenue', authorize('admin', 'provider'), getRevenueAnalytics);

router.get('/:id', getBookingById);
router.get('/:id/receipt', getBookingReceipt);
router.patch('/:id/status', authorize('provider', 'admin'), updateBookingStatus);
router.post('/:id/create-payment-order', authorize('student'), createPaymentOrder);
router.post('/:id/verify-payment', authorize('student'), verifyPayment);
router.post('/:id/cancel', cancelBooking);

module.exports = router;
