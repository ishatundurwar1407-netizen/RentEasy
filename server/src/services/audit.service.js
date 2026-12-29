const { AuditLog } = require('../models');

/**
 * Writes an immutable audit log entry for an admin action.
 * @param {Object} params
 * @param {Object} params.req - Express request object (must have req.user)
 * @param {string} params.action - Machine-readable action key (e.g. 'listing_approved')
 * @param {string} [params.targetType='other'] - Entity category
 * @param {string} [params.targetId=''] - Target document ID or identifier
 * @param {string} [params.targetLabel=''] - Human-readable label for display
 * @param {Object} [params.details={}] - Arbitrary metadata/diff payload
 * @returns {Promise<Object|null>} Created AuditLog document or null on error
 */
const logAdminAction = async ({
  req,
  action,
  targetType = 'other',
  targetId = '',
  targetLabel = '',
  details = {},
}) => {
  try {
    if (!req?.user?._id && !req?.user?.id) return null;

    const ipAddress =
      req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.ip ||
      req.socket?.remoteAddress ||
      '';

    const entry = await AuditLog.create({
      admin: req.user._id || req.user.id,
      adminName: req.user.name || '',
      adminEmail: req.user.email || '',
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      targetLabel: String(targetLabel || ''),
      details,
      ipAddress,
      userAgent: req.headers?.['user-agent'] || '',
    });

    return entry;
  } catch (err) {
    console.warn('Audit log write failed:', err.message);
    return null;
  }
};

module.exports = { logAdminAction };
