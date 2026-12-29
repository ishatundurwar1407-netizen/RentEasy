const mongoose = require('mongoose');

/**
 * RentEasy Platform Setting Schema
 * Singleton configuration for platform-wide commission fee and marketing CAC defaults.
 */
const platformSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
      immutable: true,
    },
    commissionAmount: {
      type: Number,
      default: 35,
      min: [20, 'Commission amount must be at least INR 20'],
      max: [50, 'Commission amount cannot exceed INR 50'],
    },
    cacAmount: {
      type: Number,
      default: 0,
      min: [0, 'Marketing spend / CAC cannot be negative'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Retrieves or initializes the singleton PlatformSetting document.
 * @returns {Promise<Object>}
 */
platformSettingSchema.statics.getSettings = async function () {
  let doc = await this.findOne({ key: 'default' });
  if (!doc) {
    doc = await this.create({ key: 'default', commissionAmount: 35, cacAmount: 0 });
  }
  return doc;
};

const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema);

module.exports = PlatformSetting;
