const mongoose = require('mongoose');

/**
 * RentEasy Booking Schema
 * Manages the student-to-provider reservation lifecycle with token escrow & commission.
 */
const bookingSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student reference is required'],
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing reference is required'],
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Provider reference is required'],
    },
    bookingCode: {
      type: String,
      unique: true,
      uppercase: true,
    },
    checkInDate: {
      type: Date,
      required: [true, 'Check-in date is required'],
    },
    duration: {
      type: Number,
      default: 1, // in months for PG/hostel/room; in units for services
      min: [1, 'Duration must be at least 1 unit'],
    },
    tokenAmount: {
      type: Number,
      required: [true, 'Token advance amount is required'],
      default: 500,
      min: [100, 'Minimum token advance is INR 100'],
    },
    commissionAmount: {
      type: Number,
      default: 35, // Platform commission between INR 20 - 50 (avg 35)
      min: 0,
    },
    status: {
      type: String,
      enum: {
        values: ['requested', 'approved', 'rejected', 'paid', 'completed', 'cancelled'],
        message: 'Invalid booking status',
      },
      default: 'requested',
    },
    paymentId: {
      type: String,
      default: '',
    },
    paymentDetails: {
      razorpayOrderId: { type: String, default: '' },
      razorpayPaymentId: { type: String, default: '' },
      razorpaySignature: { type: String, default: '' },
      paymentStatus: {
        type: String,
        enum: ['pending', 'authorized', 'captured', 'refunded', 'failed'],
        default: 'pending',
      },
      paidAt: { type: Date },
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    cancellationReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes (including compound indexes for hot dashboards & duplicate checks)
bookingSchema.index({ student: 1, createdAt: -1 });
bookingSchema.index({ provider: 1, createdAt: -1 });
bookingSchema.index({ student: 1, listing: 1, status: 1 });
bookingSchema.index({ listing: 1 });
bookingSchema.index({ status: 1, createdAt: -1 });

// Generate unique booking code before validation
bookingSchema.pre('validate', function (next) {
  if (!this.bookingCode) {
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    this.bookingCode = `RE-${year}-${rand}`;
  }
  next();
});

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
