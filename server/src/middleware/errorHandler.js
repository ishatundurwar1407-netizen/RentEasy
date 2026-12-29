const ApiError = require('../utils/apiError');

/**
 * Central Error Handling Middleware.
 * Catches all errors, formats them according to RentEasy standards, and returns structured JSON.
 */
const errorHandler = (err, req, res, next) => {
  let error = err;

  // Convert generic Error to ApiError if not already
  if (!(error instanceof ApiError)) {
    const statusCode = error.statusCode || (error.name === 'ValidationError' ? 400 : 500);
    const isProd500 = process.env.NODE_ENV === 'production' && statusCode >= 500;
    const message = isProd500
      ? 'Internal Server Error'
      : error.message || 'Internal Server Error';
    error = new ApiError(statusCode, message, error.errors || [], err.stack);
  }

  const response = {
    success: false,
    error: {
      code: error.statusCode === 404 ? 'RESOURCE_NOT_FOUND' : 'API_ERROR',
      message: error.message,
      ...(error.errors && error.errors.length > 0 && { errors: error.errors })
    }
  };

  // Expose stack trace in development mode only
  if (process.env.NODE_ENV === 'development') {
    response.stack = error.stack;
  }

  // Log 500 server errors
  if (error.statusCode >= 500) {
    console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(error.statusCode).json(response);
};

module.exports = errorHandler;
