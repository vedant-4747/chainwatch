const { getAddress } = require('ethers');
const { body, param } = require('express-validator');
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { syncWalletTransactions } = require('../services/transactionSyncService');

const walletIdValidation = param('walletId').isMongoId().withMessage('Wallet ID is invalid');
const createWalletValidation = [
  body('address').isString().trim().notEmpty().withMessage('Ethereum address is required'),
  body('label').optional().isString().trim().isLength({ max: 80 }),
];
const renameWalletValidation = [
  walletIdValidation,
  body('label').isString().trim().isLength({ min: 1, max: 80 }),
];

async function listWallets(req, res) {
  const wallets = await Wallet.find({ userId: req.userId }).sort({ createdAt: -1 }).lean();
  return res.status(200).json({ success: true, data: { wallets } });
}

async function addWallet(req, res) {
  let address;
  try {
    address = getAddress(req.body.address.trim());
  } catch (error) {
    throw new AppError('Enter a valid Ethereum address', 400, 'INVALID_WALLET_ADDRESS');
  }

  const wallet = await Wallet.create({
    userId: req.userId,
    address,
    addressLower: address.toLowerCase(),
    label: req.body.label || '',
  });
  return res.status(201).json({ success: true, data: { wallet } });
}

async function renameWallet(req, res) {
  const wallet = await Wallet.findOneAndUpdate(
    { _id: req.params.walletId, userId: req.userId },
    { $set: { label: req.body.label } },
    { returnDocument: 'after', runValidators: true },
  );
  if (!wallet) {
    throw new AppError('Wallet was not found', 404, 'WALLET_NOT_FOUND');
  }

  return res.status(200).json({ success: true, data: { wallet } });
}

async function deleteWallet(req, res) {
  const wallet = await Wallet.findOneAndDelete({
    _id: req.params.walletId,
    userId: req.userId,
  });
  if (!wallet) {
    throw new AppError('Wallet was not found', 404, 'WALLET_NOT_FOUND');
  }

  await Transaction.updateMany(
    { userId: req.userId, walletIds: wallet._id },
    { $pull: { walletIds: wallet._id } },
  );
  await Transaction.deleteMany({ userId: req.userId, walletIds: { $size: 0 } });

  return res.status(200).json({ success: true, data: { message: 'Wallet deleted' } });
}

async function syncWallet(req, res) {
  const result = await syncWalletTransactions(req.userId, req.params.walletId);
  return res.status(200).json({ success: true, data: result });
}

module.exports = {
  addWallet: asyncHandler(addWallet),
  createWalletValidation,
  deleteWallet: asyncHandler(deleteWallet),
  listWallets: asyncHandler(listWallets),
  renameWallet: asyncHandler(renameWallet),
  renameWalletValidation,
  syncWallet: asyncHandler(syncWallet),
  walletIdValidation,
};
