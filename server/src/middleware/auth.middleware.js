const jwt = require('jsonwebtoken');
const asyncHandler = require('./asyncHandler');
const ApiError = require('../utils/apiError');
const User = require('../models/User');
const { getJwtSecret, JWT_OPTIONS } = require('../config/jwt');

/**
 * Protect routes: Verifies JWT token and attaches current user to `req.user`.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.slice(7).trim();
  }

  if (!token) {
    return next(
      new ApiError(401, 'Authentication token missing. Please sign in to access this resource.')
    );
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: JWT_OPTIONS.algorithms,
      issuer: JWT_OPTIONS.issuer,
    });

    if (!decoded || !decoded.id) {
      return next(new ApiError(401, 'Invalid authentication token payload.'));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(
        new ApiError(401, 'The account belonging to this token no longer exists.')
      );
    }

    if (user.isBlocked) {
      return next(
        new ApiError(403, 'Your account has been suspended. Please contact support@renteasy.in.')
      );
    }

    req.user = user;
    next();
  } catch (error) {
    return next(
      new ApiError(401, 'Invalid or expired authentication token. Please sign in again.')
    );
  }
});

/**
 * Role-Based Access Control (RBAC) Guard.
 * Restricts access to one or more allowed roles.
 * @param  {...string} roles - e.g. 'admin', 'provider', 'student'
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'User identity not found in request.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Role '${req.user.role}' is not authorized to perform this action.`
        )
      );
    }

    next();
  };
};

/**
 * Optional authentication: Attaches `req.user` if a valid Bearer token is present,
 * otherwise proceeds without failing. Useful for public discovery endpoints that
 * personalize or record view telemetry when signed in.
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) return next();

    const decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: JWT_OPTIONS.algorithms,
      issuer: JWT_OPTIONS.issuer,
    });
    if (!decoded || !decoded.id) return next();
    const user = await User.findById(decoded.id);
    if (user && !user.isBlocked) {
      req.user = user;
    }
  } catch (err) {
    // Silently ignore invalid/expired tokens for optional auth routes
  }
  return next();
};

module.exports = {
  protect,
  authorize,
  optionalAuth,
};
