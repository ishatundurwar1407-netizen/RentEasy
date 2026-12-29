const crypto = require('crypto');

let cachedDevSecret = null;

/**
 * Returns the JWT signing/verification secret.
 * In production, JWT_SECRET is strictly required (throws if missing or too short).
 * In development/test, falls back to a process-scoped CSPRNG secret so no static
 * secret is ever hardcoded in source control.
 * @returns {string} Active JWT secret
 */
const getJwtSecret = () => {
  const envSecret = process.env.JWT_SECRET;
  if (envSecret && envSecret.trim().length > 0) {
    if (process.env.NODE_ENV === 'production' && envSecret.trim().length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    return envSecret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
  }

  if (!cachedDevSecret) {
    cachedDevSecret = crypto.randomBytes(48).toString('hex');
  }
  return cachedDevSecret;
};

const JWT_OPTIONS = {
  issuer: 'renteasy-api',
  algorithms: ['HS256'],
};

module.exports = {
  getJwtSecret,
  JWT_OPTIONS,
};
