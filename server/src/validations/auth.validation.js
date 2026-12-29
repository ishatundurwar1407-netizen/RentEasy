const { body } = require('express-validator');

/**
 * Validation rules for user registration.
 */
const registerValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be between 2 and 60 characters'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('role')
    .optional()
    .isIn(['student', 'provider'])
    .withMessage("Role must be either 'student' or 'provider'"),
  body('phone')
    .optional({ checkFalsy: true })
    .customSanitizer((val) => (typeof val === 'string' ? val.replace(/[\s-]/g, '') : val))
    .matches(/^[+]?[0-9]{10,14}$/)
    .withMessage('Please provide a valid phone number'),
];

/**
 * Validation rules for user login.
 */
const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

/**
 * Validation rules for profile updates.
 */
const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Name must be between 2 and 60 characters'),
  body('phone')
    .optional()
    .trim(),
  body('college')
    .optional()
    .trim(),
  body('preferences.budgetMin')
    .optional()
    .isNumeric()
    .withMessage('Minimum budget must be a valid number'),
  body('preferences.budgetMax')
    .optional()
    .isNumeric()
    .withMessage('Maximum budget must be a valid number'),
  body('preferences.preferredTypes')
    .optional()
    .isArray()
    .withMessage('Preferred types must be an array'),
  body('preferences.preferredTypes.*')
    .optional()
    .isIn(['pg', 'hostel', 'room', 'flat', 'mess', 'laundry', 'transport', 'healthcare', 'other'])
    .withMessage('Invalid preferred listing type'),
  body('preferences.preferredLocation')
    .optional()
    .trim(),
  body('preferences.genderPref')
    .optional()
    .isIn(['male', 'female', 'any'])
    .withMessage('Gender preference must be male, female, or any'),
  body('preferences.facilities')
    .optional()
    .isArray()
    .withMessage('Facilities must be an array'),
  body('studentProfile.college')
    .optional()
    .trim(),
  body('studentProfile.preferences.budgetMax')
    .optional()
    .isNumeric()
    .withMessage('Budget must be a valid number'),
  body('providerProfile.businessName')
    .optional()
    .trim(),
];

/**
 * Validation rules for changing password.
 */
const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),
];

/**
 * Validation rules for forgot password.
 */
const forgotPasswordValidation = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
];

/**
 * Validation rules for reset password.
 */
const resetPasswordValidation = [
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long'),
];

module.exports = {
  registerValidation,
  loginValidation,
  updateProfileValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
};
