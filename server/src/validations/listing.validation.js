const { body, query } = require('express-validator');

/**
 * Validation rules for creating a listing.
 */
const createListingValidation = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 3, max: 140 })
    .withMessage('Title must be between 3 and 140 characters'),
  body('category')
    .isIn(['pg', 'hostel', 'room', 'flat', 'mess', 'laundry', 'transport', 'healthcare', 'other'])
    .withMessage('Invalid listing category'),
  body('description')
    .trim()
    .isLength({ min: 20 })
    .withMessage('Description must be at least 20 characters long'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),
  body('priceUnit')
    .optional()
    .isIn(['month', 'day', 'year', 'meal', 'item', 'trip', 'service'])
    .withMessage('Invalid price unit'),
  body('deposit')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Deposit must be a positive number'),
  body('address')
    .trim()
    .notEmpty()
    .withMessage('Street address is required'),
  body('coordinates')
    .custom((val) => {
      let coords = val;
      if (typeof val === 'string') {
        try {
          coords = JSON.parse(val);
        } catch {
          throw new Error('Coordinates must be a valid [longitude, latitude] array');
        }
      }
      if (
        !Array.isArray(coords) ||
        coords.length !== 2 ||
        Number.isNaN(Number(coords[0])) ||
        Number.isNaN(Number(coords[1]))
      ) {
        throw new Error('Coordinates must be an array of [longitude, latitude]');
      }
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
        throw new Error('Coordinates must be valid [longitude, latitude] degrees');
      }
      return true;
    }),
  body('genderType')
    .optional()
    .isIn(['boys', 'girls', 'co-ed', 'all'])
    .withMessage('Gender suitability must be boys, girls, co-ed, or all'),
  body('totalUnits')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Total units must be at least 1'),
  body('availableUnits')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Available units cannot be negative'),
];

/**
 * Validation rules for searching & filtering listings.
 */
const queryListingsValidation = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('minPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('maxPrice').optional().isFloat({ min: 0 }).toFloat(),
  query('category')
    .optional()
    .isIn(['pg', 'hostel', 'room', 'flat', 'mess', 'laundry', 'transport', 'healthcare', 'other', 'all'])
    .withMessage('Invalid category filter'),
  query('genderType')
    .optional()
    .isIn(['boys', 'girls', 'co-ed', 'all'])
    .withMessage('Invalid gender type filter'),
  query('verifiedOnly').optional().isBoolean().toBoolean(),
  query('availableOnly').optional().isBoolean().toBoolean(),
  query('minRating').optional().isFloat({ min: 1, max: 5 }).toFloat(),
  query('lat').optional().isFloat({ min: -90, max: 90 }).toFloat(),
  query('lng').optional().isFloat({ min: -180, max: 180 }).toFloat(),
  query('maxDistance').optional().isFloat({ min: 0 }).toFloat(),
  query('sort')
    .optional()
    .isIn(['popularity', 'price_asc', 'price_desc', 'rating_desc', 'nearest', 'newest'])
    .withMessage('Invalid sort parameter'),
];

/**
 * Validation rules for updating listing vacancy/availability.
 */
const updateAvailabilityValidation = [
  body('availableUnits')
    .notEmpty()
    .withMessage('availableUnits is required')
    .isInt({ min: 0 })
    .withMessage('availableUnits must be a non-negative integer'),
  body('totalUnits')
    .optional()
    .isInt({ min: 1 })
    .withMessage('totalUnits must be at least 1'),
];

module.exports = {
  createListingValidation,
  queryListingsValidation,
  updateAvailabilityValidation,
};
