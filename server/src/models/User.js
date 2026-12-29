const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getJwtSecret, JWT_OPTIONS } = require('../config/jwt');

/**
 * RentEasy User Schema
 * Models students, property/service providers, and platform administrators.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your full name'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [60, 'Name cannot exceed 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    passwordHash: {
      type: String,
      select: false,
    },
    phone: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: {
        values: ['student', 'provider', 'admin'],
        message: 'Role must be student, provider, or admin',
      },
      default: 'student',
    },
    firebaseUid: {
      type: String,
      unique: true,
      sparse: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    college: {
      type: String,
      default: 'MIT Academy of Engineering (MITAOE), Alandi',
      trim: true,
    },
    preferences: {
      budgetMin: {
        type: Number,
        default: 2000,
        min: [0, 'Budget minimum cannot be negative'],
      },
      budgetMax: {
        type: Number,
        default: 10000,
        min: [500, 'Budget maximum must be at least 500'],
      },
      preferredTypes: {
        type: [String],
        enum: ['pg', 'hostel', 'room', 'flat', 'mess', 'laundry', 'transport', 'healthcare', 'other'],
        default: ['pg', 'hostel', 'mess'],
      },
      preferredLocation: {
        type: String,
        default: 'Alandi',
        trim: true,
      },
      genderPref: {
        type: String,
        enum: ['male', 'female', 'any'],
        default: 'any',
      },
      facilities: {
        type: [String],
        default: ['wifi', 'attached_bathroom'],
      },
    },
    savedListings: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Listing',
      },
    ],
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
    },
    referredBy: {
      type: String,
      trim: true,
      uppercase: true,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isAmbassador: {
      type: Boolean,
      default: false,
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    providerDetails: {
      businessName: { type: String, default: '', trim: true },
      idDocumentUrl: { type: String, default: '' },
      propertyProofUrl: { type: String, default: '' },
      gstNumber: { type: String, default: '', trim: true },
      verificationStatus: {
        type: String,
        enum: ['unverified', 'pending', 'verified', 'rejected'],
        default: 'unverified',
      },
      verificationRejectionReason: { type: String, default: '' },
      verificationSubmittedAt: { type: Date },
      verificationVerifiedAt: { type: Date },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
userSchema.index({ role: 1 });
userSchema.index({ isBlocked: 1 });

/**
 * Pre-save hook: Hash password and generate referral code if not present.
 */
userSchema.pre('save', async function (next) {
  // Generate unique referral code for students/providers if missing
  if (!this.referralCode) {
    const randomHex = Math.random().toString(36).substring(2, 7).toUpperCase();
    const prefix = this.name ? this.name.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'RE') : 'RE';
    this.referralCode = `${prefix}${randomHex}`;
  }

  // Hash password if modified
  if (!this.isModified('passwordHash') || !this.passwordHash) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
  next();
});

/**
 * Compare plain text password with hashed password.
 * @param {string} candidatePassword
 * @returns {Promise<boolean>}
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.passwordHash) return false;
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

/**
 * Generate signed JWT Token for user session.
 * @returns {string}
 */
userSchema.methods.generateAuthToken = function () {
  const payload = {
    id: this._id,
    email: this.email,
    role: this.role,
    name: this.name,
  };

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn,
    issuer: JWT_OPTIONS.issuer,
    algorithm: JWT_OPTIONS.algorithms[0],
  });
};

/**
 * Generate and hash password reset token.
 * Sets 15 minute expiration on user record.
 * @returns {string} Raw reset token string
 */
userSchema.methods.getResetPasswordToken = function () {
  // Generate random 20-byte token
  const resetToken = crypto.randomBytes(20).toString('hex');

  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  // Set expire time (15 minutes)
  this.resetPasswordExpire = Date.now() + 15 * 60 * 1000;

  return resetToken;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
