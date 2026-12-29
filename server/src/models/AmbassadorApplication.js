const mongoose = require('mongoose');

/**
 * RentEasy Student Ambassador Application Schema
 * Tracks student applications for the Campus Ambassador program.
 */
const ambassadorApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone / WhatsApp number is required'],
      trim: true,
    },
    college: {
      type: String,
      required: [true, 'College name is required'],
      trim: true,
      default: 'MIT Academy of Engineering (MITAOE), Alandi',
    },
    year: {
      type: String,
      enum: ['FE', 'SE', 'TE', 'BE', 'PG', 'Other'],
      required: [true, 'Year of study is required'],
    },
    branch: {
      type: String,
      required: [true, 'Branch / department is required'],
      trim: true,
    },
    area: {
      type: String,
      default: 'Alandi',
      trim: true,
    },
    motivation: {
      type: String,
      required: [true, 'Please share why you want to become an ambassador'],
      trim: true,
      minlength: [20, 'Please write at least 20 characters'],
      maxlength: [1000, 'Motivation cannot exceed 1000 characters'],
    },
    socialHandle: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

ambassadorApplicationSchema.index({ email: 1 });
ambassadorApplicationSchema.index({ user: 1 });
ambassadorApplicationSchema.index({ status: 1 });

const AmbassadorApplication = mongoose.model(
  'AmbassadorApplication',
  ambassadorApplicationSchema
);

module.exports = AmbassadorApplication;
