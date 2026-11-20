const express = require('express');
const {
  createBooking,
  getMyBookings,
  getProviderBookings,
  updateBookingStatus,
} = require('../controllers/booking.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/', protect, authorize('student'), createBooking);
router.get('/my-bookings', protect, authorize('student'), getMyBookings);
router.get('/provider-requests', protect, authorize('provider'), getProviderBookings);
router.patch('/:id/status', protect, authorize('provider', 'admin'), updateBookingStatus);

module.exports = router;
