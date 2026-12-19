const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    walletIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Wallet',
      },
    ],
    chainId: {
      type: Number,
      required: true,
      default: 1,
    },
    hash: {
      type: String,
      required: true,
      lowercase: true,
    },
    fromAddress: {
      type: String,
      required: true,
      lowercase: true,
    },
    toAddress: {
      type: String,
      required: true,
      lowercase: true,
    },
    valueWei: {
      type: String,
      required: true,
      match: /^\d+$/,
    },
    blockNumber: {
      type: Number,
      required: true,
    },
    timestamp: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'pending'],
      required: true,
    },
    direction: {
      type: String,
      enum: ['incoming', 'outgoing', 'internal', 'none'],
      required: true,
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    gasUsed: {
      type: String,
      default: '0',
    },
  },
  { timestamps: true },
);

transactionSchema.index({ userId: 1, chainId: 1, hash: 1 }, { unique: true });
transactionSchema.index({ userId: 1, timestamp: -1 });
transactionSchema.index({ userId: 1, isFlagged: 1, timestamp: -1 });

module.exports =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
