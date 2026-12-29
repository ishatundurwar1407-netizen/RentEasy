/**
 * RentEasy Controllers Registry
 */
const authController = require('./auth.controller');
const listingController = require('./listing.controller');
const reviewController = require('./review.controller');
const bookingController = require('./booking.controller');
const recommendationController = require('./recommendation.controller');
const providerController = require('./provider.controller');
const subscriptionController = require('./subscription.controller');

module.exports = {
  authController,
  listingController,
  reviewController,
  bookingController,
  recommendationController,
  providerController,
  subscriptionController,
};
