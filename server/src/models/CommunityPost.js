const mongoose = require('mongoose');

/**
 * RentEasy Community Post Schema
 * Allows students to share campus tips, mess reviews, and housing recommendations.
 */
const communityPostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Post author is required'],
    },
    title: {
      type: String,
      required: [true, 'Post title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    content: {
      type: String,
      required: [true, 'Post content is required'],
      trim: true,
    },
    tags: {
      type: [String],
      default: ['mitaoe', 'campus-tips'],
    },
    category: {
      type: String,
      enum: ['tips', 'recommendations', 'questions'],
      default: 'tips',
    },
    area: {
      type: String,
      default: 'Alandi',
      trim: true,
    },
    college: {
      type: String,
      default: 'MITAOE, Alandi',
      trim: true,
    },
    recommendedListing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      default: null,
    },
    reports: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        reason: {
          type: String,
          required: true,
          trim: true,
          maxlength: 300,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    reportedCount: {
      type: Number,
      default: 0,
    },
    isHidden: {
      type: Boolean,
      default: false,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    likeCount: {
      type: Number,
      default: 0,
    },
    comments: [
      {
        author: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        text: {
          type: String,
          required: true,
          trim: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    commentCount: {
      type: Number,
      default: 0,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
communityPostSchema.index({ author: 1 });
communityPostSchema.index({ tags: 1 });
communityPostSchema.index({ category: 1 });
communityPostSchema.index({ area: 1 });
communityPostSchema.index({ college: 1 });
communityPostSchema.index({ isHidden: 1 });
communityPostSchema.index({ createdAt: -1 });
communityPostSchema.index({ isHidden: 1, isPinned: -1, createdAt: -1 });

const CommunityPost = mongoose.model('CommunityPost', communityPostSchema);

module.exports = CommunityPost;
