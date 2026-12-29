const ApiError = require('../utils/apiError');

// Fields whose exact raw characters must never be altered (passwords, tokens, signatures)
const SENSITIVE_SKIP_KEYS = new Set([
  'password',
  'newPassword',
  'currentPassword',
  'confirmPassword',
  'passwordHash',
  'razorpaySignature',
  'idToken',
  'token',
  'resetToken',
]);

// Regex patterns for dangerous XSS constructs
const SCRIPT_TAG_RE = /<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi;
const DANGEROUS_TAG_RE = /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|base|form)\b[^>]*>/gi;
const INLINE_HANDLER_RE = /\bon[a-z]{2,20}\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const JS_URI_RE = /\b(?:javascript|vbscript|data)\s*:/gi;

/**
 * Strips dangerous HTML/script payloads from a string while preserving normal text.
 * @param {string} value - Raw string input
 * @returns {string} Sanitized string
 */
const sanitizeString = (value) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/\0/g, '')
    .replace(SCRIPT_TAG_RE, '')
    .replace(DANGEROUS_TAG_RE, '')
    .replace(INLINE_HANDLER_RE, '')
    .replace(JS_URI_RE, '');
};

/**
 * Recursively removes NoSQL operator injection keys (starting with `$` or containing `.`)
 * and prototype-pollution keys (`__proto__`, `constructor`, `prototype`), while stripping
 * basic XSS payloads from non-sensitive string fields.
 * @param {*} input - Incoming object, array, or primitive
 * @param {boolean} isQuery - Whether sanitizing req.query/req.params
 * @returns {{ value: *, strippedOperators: boolean }}
 */
const sanitizeValue = (input, isQuery = false) => {
  let strippedOperators = false;

  const walk = (node, keyName = '') => {
    if (node === null || node === undefined) return node;

    if (typeof node === 'string') {
      if (SENSITIVE_SKIP_KEYS.has(keyName)) return node;
      return sanitizeString(node);
    }

    if (Array.isArray(node)) {
      return node.map((item) => walk(item, keyName));
    }

    if (typeof node === 'object') {
      const clean = {};
      for (const [key, val] of Object.entries(node)) {
        // Block prototype pollution and MongoDB operator injection ($gt, $ne, a.b)
        if (
          key === '__proto__' ||
          key === 'constructor' ||
          key === 'prototype' ||
          key.startsWith('$') ||
          key.includes('.')
        ) {
          strippedOperators = true;
          continue;
        }
        // Prevent HTTP parameter pollution on scalar query params like sort/page/limit
        if (isQuery && Array.isArray(val) && ['page', 'limit', 'sort', 'q', 'location', 'minPrice', 'maxPrice'].includes(key)) {
          clean[key] = walk(val[val.length - 1], key);
          continue;
        }
        clean[key] = walk(val, key);
      }
      return clean;
    }

    return node;
  };

  return { value: walk(input), strippedOperators };
};

/**
 * Escapes HTML special characters for safe interpolation into emails or HTML templates.
 * @param {string} value - Raw string
 * @returns {string} HTML-escaped string
 */
const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Express middleware that defends against NoSQL injection, prototype pollution,
 * parameter pollution, and reflected/stored XSS payloads in request inputs.
 */
const sanitizeRequest = (req, res, next) => {
  try {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeValue(req.body, false).value;
    }
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeValue(req.query, true).value;
    }
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeValue(req.params, true).value;
    }
    return next();
  } catch (err) {
    return next(new ApiError(400, 'Malformed request payload.'));
  }
};

module.exports = {
  sanitizeRequest,
  sanitizeString,
  sanitizeValue,
  escapeHtml,
};
