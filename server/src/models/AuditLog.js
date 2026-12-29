const mongoose = require('mongoose');

/**
 * RentEasy Admin Audit Log Schema
 * Immutable record of every administrative action performed on the platform.
 */
const auditLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Admin reference is required'],
    },
    adminName: {
      type: String,
      default: '',
      trim: true,
    },
    adminEmail: {
      type: String,
      default: '',
      trim: true,
    },
    action: {
      type: String,
      required: [true, 'Audit action name is required'],
      trim: true,
    },
    targetType: {
      type: String,
      enum: ['listing', 'review', 'user', 'settings', 'support_ticket', 'report', 'other'],
      default: 'other',
    },
    targetId: {
      type: String,
      default: '',
      trim: true,
    },
    targetLabel: {
      type: String,
      default: '',
      trim: true,
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ admin: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ targetType: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

module.exports = AuditLog;
