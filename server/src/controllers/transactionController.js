const { query } = require('express-validator');
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const AppError = require('../utils/AppError');
const { formatWeiToEth } = require('../utils/ethAmount');
const asyncHandler = require('../utils/asyncHandler');

const allowedDirections = ['incoming', 'outgoing', 'internal', 'none'];
const allowedStatuses = ['success', 'failed', 'pending'];
const allowedSorts = ['timestamp', 'blockNumber', 'createdAt'];
const filterValidation = [
  query('page').optional().isInt({ min: 1, max: 1000000 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('direction').optional().isIn(allowedDirections),
  query('status').optional().isIn(allowedStatuses),
  query('flagged').optional().isIn(['true', 'false']),
  query('walletId').optional().isMongoId(),
  query('sortBy').optional().isIn(allowedSorts),
  query('sortOrder').optional().isIn(['asc', 'desc']),
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseDate(value, field) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`${field} must be a valid date`, 400, 'INVALID_FILTER');
  }
  return date;
}

function transactionDto(transaction) {
  return {
    ...transaction,
    valueEth: formatWeiToEth(transaction.valueWei),
  };
}

async function listTransactions(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 25);
  const filter = { userId: req.userId };

  if (req.query.direction) filter.direction = req.query.direction;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.flagged !== undefined) filter.isFlagged = req.query.flagged === 'true';
  if (req.query.walletId) {
    const walletExists = await Wallet.exists({ _id: req.query.walletId, userId: req.userId });
    if (!walletExists) throw new AppError('Wallet was not found', 404, 'WALLET_NOT_FOUND');
    filter.walletIds = req.query.walletId;
  }

  const from = parseDate(req.query.from, 'from');
  const to = parseDate(req.query.to, 'to');
  if (from && to && from > to) {
    throw new AppError('from must not be later than to', 400, 'INVALID_FILTER');
  }
  if (from || to) {
    filter.timestamp = {};
    if (from) filter.timestamp.$gte = from;
    if (to) filter.timestamp.$lte = to;
  }

  if (req.query.search) {
    const search = escapeRegex(String(req.query.search).slice(0, 100));
    const pattern = new RegExp(search, 'i');
    filter.$or = [
      { hash: pattern },
      { fromAddress: pattern },
      { toAddress: pattern },
    ];
  }

  const sortBy = req.query.sortBy || 'timestamp';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ [sortBy]: sortOrder, _id: sortOrder })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      transactions: transactions.map(transactionDto),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    },
  });
}

module.exports = {
  filterValidation,
  listTransactions: asyncHandler(listTransactions),
};
