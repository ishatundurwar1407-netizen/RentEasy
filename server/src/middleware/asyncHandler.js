/**
 * Wraps asynchronous route handlers to forward errors to the central error middleware.
 * @param {Function} fn - Asynchronous Express route handler
 * @returns {Function} Express middleware handler
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
