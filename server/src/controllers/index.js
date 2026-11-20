/**
 * RentEasy Controllers Registry
 */
const authController = require('./auth.controller');
const listingController = require('./listing.controller');
const reviewController = require('./review.controller');
const bookingController = require('./booking.controller');

module.exports = {
  authController,
  listingController,
  reviewController,
  bookingController,
};
