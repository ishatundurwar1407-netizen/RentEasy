const mongoose = require('mongoose');

/**
 * RentEasy Activity Log Schema
 * Records user interactions to power personalized recommendations and recently viewed lists.
 */
const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    action: {
      type: String,
      enum: [
        'view_listing',
        'search',
        'save_listing',
        'contact_owner',
        'initiate_booking',
        'leave_review',
        'filter_change',
      ],
      required: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
    },
    metadata: {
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

// Indexes
activityLogSchema.index({ user: 1, action: 1, createdAt: -1 });
activityLogSchema.index({ listing: 1 });
activityLogSchema.index({ createdAt: -1 });

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

module.exports = ActivityLog;
