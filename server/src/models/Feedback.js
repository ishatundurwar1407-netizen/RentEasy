const mongoose = require('mongoose');

/**
 * RentEasy Feedback (CSAT) Schema
 * Collects Customer Satisfaction ratings 48h post-move-in.
 */
const feedbackSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    feedbackType: {
      type: String,
      enum: ['csat', 'general'],
      default: 'csat',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Feedback must be submitted by a user'],
    },
    score: {
      type: Number,
      required: [true, 'CSAT Score is required (1-5)'],
      min: [1, 'Score must be at least 1'],
      max: [5, 'Score cannot exceed 5'],
    },
    photosMatchedReality: {
      type: Boolean,
      default: true,
    },
    comments: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      enum: ['housing_quality', 'owner_behavior', 'booking_experience', 'mess_food', 'other'],
      default: 'housing_quality',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
feedbackSchema.index({ booking: 1 });
feedbackSchema.index({ score: 1 });
feedbackSchema.index({ user: 1 });

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = Feedback;
