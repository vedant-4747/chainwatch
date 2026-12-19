const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    address: {
      type: String,
      required: true,
    },
    addressLower: {
      type: String,
      required: true,
      lowercase: true,
    },
    label: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

walletSchema.index({ userId: 1, addressLower: 1 }, { unique: true });

module.exports = mongoose.models.Wallet || mongoose.model('Wallet', walletSchema);
