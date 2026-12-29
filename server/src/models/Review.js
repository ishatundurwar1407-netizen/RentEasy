const mongoose = require('mongoose');
const { invalidateListingCache } = require('../utils/cache');

/**
 * RentEasy Review Schema
 * Strictly gated: Only users with a completed booking or verified visit can post a review.
 */
const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Review must belong to a user'],
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Review must be associated with a listing'],
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Review must be linked to a verified booking'],
      unique: true, // Only one review allowed per booking
    },
    rating: {
      type: Number,
      required: [true, 'Please provide an overall rating from 1 to 5'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    ratingBreakdown: {
      cleanliness: { type: Number, min: 1, max: 5, default: 5 },
      food: { type: Number, min: 1, max: 5 },
      safety: { type: Number, min: 1, max: 5, default: 5 },
      amenities: { type: Number, min: 1, max: 5, default: 5 },
    },
    comment: {
      type: String,
      required: [true, 'Please provide a detailed review comment'],
      trim: true,
      minlength: [10, 'Review comment must be at least 10 characters long'],
      maxlength: [1000, 'Review comment cannot exceed 1000 characters'],
    },
    photos: {
      type: [String],
      default: [],
    },
    ownerReply: {
      message: { type: String, trim: true, default: '' },
      repliedAt: { type: Date },
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    helpfulVotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    reportedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isHidden: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes (compound indexes for listing reviews, avgRating agg & user history)
reviewSchema.index({ listing: 1, isHidden: 1, createdAt: -1 });
reviewSchema.index({ user: 1, createdAt: -1 });
reviewSchema.index({ rating: -1 });
reviewSchema.index({ isHidden: 1 });

/**
 * Static method to calculate and update average rating on Listing.
 */
reviewSchema.statics.calculateAverageRating = async function (listingId) {
  const stats = await this.aggregate([
    {
      $match: { listing: listingId, isHidden: false },
    },
    {
      $group: {
        _id: '$listing',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const Listing = mongoose.model('Listing');
  if (stats.length > 0) {
    await Listing.findByIdAndUpdate(listingId, {
      avgRating: Math.round(stats[0].avgRating * 10) / 10,
      reviewCount: stats[0].reviewCount,
    });
  } else {
    await Listing.findByIdAndUpdate(listingId, {
      avgRating: 0,
      reviewCount: 0,
    });
  }
  invalidateListingCache();
};

reviewSchema.post('save', function () {
  this.constructor.calculateAverageRating(this.listing);
});

reviewSchema.post('findOneAndDelete', async function (doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.listing);
  }
});

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
