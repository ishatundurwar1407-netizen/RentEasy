/**
 * Common formatting and currency utilities for RentEasy
 */

/**
 * Format INR currency
 * @param {number} amount
 * @returns {string}
 */
export const formatINR = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};
