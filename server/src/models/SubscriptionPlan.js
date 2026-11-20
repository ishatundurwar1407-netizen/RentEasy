const mongoose = require('mongoose');

/**
 * RentEasy Subscription Plan Schema
 * Configures provider SaaS pricing tiers (Free, Basic, Premium).
 */
const subscriptionPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    tier: {
      type: String,
      enum: ['free', 'basic', 'premium'],
      required: true,
      unique: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0, // in INR
    },
    durationDays: {
      type: Number,
      default: 30,
    },
    features: {
      type: [String],
      default: [],
    },
    maxListings: {
      type: Number,
      default: 1,
    },
    commissionDiscount: {
      type: Number,
      default: 0, // In INR or percentage
    },
    isFeaturedPlacement: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const SubscriptionPlan = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);

module.exports = SubscriptionPlan;
