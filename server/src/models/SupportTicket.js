const mongoose = require('mongoose');

/**
 * RentEasy Support Ticket Schema
 * Dedicated customer dispute resolution and user helpdesk tracking.
 */
const supportTicketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      uppercase: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User is required for support ticket'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [150, 'Subject cannot exceed 150 characters'],
    },
    message: {
      type: String,
      required: [true, 'Message description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['booking_issue', 'deposit_refund', 'owner_dispute', 'verification', 'technical', 'other'],
      default: 'booking_issue',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolutionNotes: {
      type: String,
      default: '',
    },
    resolvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
supportTicketSchema.index({ user: 1, createdAt: -1 });
supportTicketSchema.index({ status: 1, createdAt: -1 });
supportTicketSchema.index({ priority: 1 });

// Generate ticket code before validation
supportTicketSchema.pre('validate', function (next) {
  if (!this.ticketId) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    this.ticketId = `TICK-${new Date().getFullYear()}-${rand}`;
  }
  next();
});

const SupportTicket = mongoose.model('SupportTicket', supportTicketSchema);

module.exports = SupportTicket;
