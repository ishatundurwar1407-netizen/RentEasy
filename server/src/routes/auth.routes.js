const express = require('express');
const { authController } = require('../controllers');
const { protect, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate');
const { authLimiter, passwordResetLimiter } = require('../middleware/rateLimiter');
const {
  registerValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
} = require('../validations/auth.validation');

const router = express.Router();

// Public Routes with Rate Limiting
router.post('/register', authLimiter, registerValidation, validate, authController.register);
router.post('/login', authLimiter, loginValidation, validate, authController.login);
router.post('/google', authLimiter, authController.googleAuth);
router.post('/forgot-password', passwordResetLimiter, forgotPasswordValidation, validate, authController.forgotPassword);
router.put('/reset-password/:resetToken', passwordResetLimiter, resetPasswordValidation, validate, authController.resetPassword);

// Protected Routes
router.get('/me', protect, authController.getMe);
router.put('/profile', protect, updateProfileValidation, validate, authController.updateProfile);
router.put('/change-password', protect, changePasswordValidation, validate, authController.changePassword);

// Student Saved Listings (Wishlist)
router.post(
  '/saved-listings/:listingId',
  protect,
  authorize('student', 'admin'),
  authController.toggleSavedListing
);
router.get(
  '/saved-listings',
  protect,
  authorize('student', 'admin'),
  authController.getSavedListings
);

// Referral summary & share link
router.get('/referrals', protect, authController.getMyReferrals);

module.exports = router;
