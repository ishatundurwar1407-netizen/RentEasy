const mongoose = require('mongoose');

/**
 * RentEasy Listing Schema
 * Accommodates PGs, Hostels, Rooms, Flats, Messes, Laundry, Transport, and Healthcare.
 */
const listingSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A listing must belong to a provider'],
    },
    title: {
      type: String,
      required: [true, 'Listing title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: {
        values: ['pg', 'hostel', 'room', 'flat', 'mess', 'laundry', 'transport', 'healthcare', 'other'],
        message: 'Invalid listing category',
      },
      required: [true, 'Category is required'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters long'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    priceUnit: {
      type: String,
      enum: ['month', 'day', 'year', 'meal', 'item', 'trip', 'service'],
      default: 'month',
    },
    deposit: {
      type: Number,
      default: 0,
      min: [0, 'Security deposit cannot be negative'],
    },
    address: {
      type: String,
      required: [true, 'Street address is required'],
      trim: true,
    },
    city: {
      type: String,
      default: 'Pune',
      trim: true,
    },
    area: {
      type: String,
      default: 'Alandi',
      trim: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: [true, 'Coordinates [longitude, latitude] are required'],
        validate: {
          validator: function (val) {
            return (
              Array.isArray(val) &&
              val.length === 2 &&
              val[0] >= -180 &&
              val[0] <= 180 &&
              val[1] >= -90 &&
              val[1] <= 90
            );
          },
          message: 'Coordinates must be valid [longitude, latitude] degrees',
        },
      },
    },
    distanceFromCollege: {
      type: Number, // Distance in kilometers from MITAOE, Alandi
      default: 0.5,
      min: 0,
    },
    images: [
      {
        url: { type: String, required: true },
        caption: { type: String, default: '' },
        isPrimary: { type: Boolean, default: false },
      },
    ],
    facilities: {
      type: [String],
      default: [],
    },
    rules: {
      type: [String],
      default: [],
    },
    genderType: {
      type: String,
      enum: {
        values: ['boys', 'girls', 'co-ed', 'all'],
        message: 'genderType must be boys, girls, co-ed, or all',
      },
      default: 'all',
    },
    totalUnits: {
      type: Number,
      default: 1,
      min: [1, 'Total units must be at least 1'],
    },
    availableUnits: {
      type: Number,
      default: 1,
      min: [0, 'Available units cannot be negative'],
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ['pending', 'info_requested', 'verified', 'rejected'],
        message: 'Status must be pending, info_requested, verified, or rejected',
      },
      default: 'pending',
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verifiedAt: {
      type: Date,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    infoRequestNote: {
      type: String,
      default: '',
    },
    verificationDocuments: [
      {
        docType: {
          type: String,
          enum: ['property_deed', 'electricity_bill', 'id_proof', 'police_verification', 'other'],
          default: 'other',
        },
        documentUrl: {
          type: String,
          required: true,
        },
        title: {
          type: String,
          default: '',
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    verificationAudit: {
      documentsVerified: { type: Boolean, default: false },
      physicalVisited: { type: Boolean, default: false },
      hygieneChecked: { type: Boolean, default: false },
      wifiTested: { type: Boolean, default: false },
      inspectorName: { type: String, default: '' },
      inspectionDate: { type: Date },
      notes: { type: String, default: '' },
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    avgRating: {
      type: Number,
      default: 0,
      min: [0, 'Rating cannot be below 0'],
      max: [5, 'Rating cannot exceed 5'],
      set: (val) => Math.round(val * 10) / 10,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'archived'],
      default: 'active',
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
listingSchema.index({ location: '2dsphere' });
listingSchema.index({ category: 1, status: 1 });
listingSchema.index({ status: 1, category: 1, price: 1 });
listingSchema.index({ status: 1, verificationStatus: 1, isFeatured: -1, avgRating: -1 });
listingSchema.index({ status: 1, isFeatured: -1, createdAt: -1 });
listingSchema.index({ status: 1, isFeatured: -1, distanceFromCollege: 1 });
listingSchema.index({ price: 1 });
listingSchema.index({ avgRating: -1 });
listingSchema.index({ verificationStatus: 1 });
listingSchema.index({ isFeatured: -1 });
listingSchema.index({ provider: 1 });

// Full-text search index
listingSchema.index({
  title: 'text',
  description: 'text',
  area: 'text',
  facilities: 'text',
});

// Auto-generate slug before validation
listingSchema.pre('validate', function (next) {
  if (this.title && (!this.slug || this.isModified('title'))) {
    const slugBase = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const rand = Math.random().toString(36).substring(2, 6);
    this.slug = `${slugBase}-${rand}`;
  }
  next();
});

const Listing = mongoose.model('Listing', listingSchema);

module.exports = Listing;
