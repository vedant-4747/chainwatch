const Transaction = require('../models/Transaction');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const { formatWeiToEth, parseEthToWei } = require('../utils/ethAmount');
const AppError = require('../utils/AppError');

function transactionDto(transaction) {
  return {
    ...transaction,
    valueEth: formatWeiToEth(transaction.valueWei),
  };
}

async function updateThreshold(userId, thresholdEth) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User account was not found', 404, 'USER_NOT_FOUND');
  }
  user.thresholdEth = thresholdEth;
  await user.save();

  const thresholdWei = parseEthToWei(thresholdEth);
  const cursor = Transaction.find({ userId }).select('_id valueWei status').cursor();
  let operations = [];

  for await (const transaction of cursor) {
    operations.push({
      updateOne: {
        filter: { _id: transaction._id, userId },
        update: {
          $set: {
            isFlagged:
              transaction.status === 'success' &&
              BigInt(transaction.valueWei) > thresholdWei,
          },
        },
      },
    });

    if (operations.length === 500) {
      await Transaction.bulkWrite(operations, { ordered: false });
      operations = [];
    }
  }
  if (operations.length) {
    await Transaction.bulkWrite(operations, { ordered: false });
  }

  return user;
}

async function getDashboardSummary(userId) {
  const [walletCount, transactionCount, flaggedCount, recent] = await Promise.all([
    Wallet.countDocuments({ userId }),
    Transaction.countDocuments({ userId }),
    Transaction.countDocuments({ userId, isFlagged: true }),
    Transaction.find({ userId }).sort({ timestamp: -1 }).limit(10).lean(),
  ]);

  const totals = {
    incoming: { count: 0, valueWei: 0n },
    outgoing: { count: 0, valueWei: 0n },
    internal: { count: 0, valueWei: 0n },
  };
  let totalSuccessfulWei = 0n;
  const byDay = new Map();
  const cursor = Transaction.find({ userId, status: 'success' })
    .select('timestamp valueWei direction')
    .cursor();

  for await (const transaction of cursor) {
    const valueWei = BigInt(transaction.valueWei);
    totalSuccessfulWei += valueWei;
    if (totals[transaction.direction]) {
      totals[transaction.direction].count += 1;
      totals[transaction.direction].valueWei += valueWei;
    }

    const date = transaction.timestamp.toISOString().slice(0, 10);
    if (!byDay.has(date)) {
      byDay.set(date, { date, incomingWei: 0n, outgoingWei: 0n, internalWei: 0n });
    }
    const daily = byDay.get(date);
    if (transaction.direction === 'incoming') daily.incomingWei += valueWei;
    if (transaction.direction === 'outgoing') daily.outgoingWei += valueWei;
    if (transaction.direction === 'internal') daily.internalWei += valueWei;
  }

  const activity = {};
  for (const [direction, values] of Object.entries(totals)) {
    activity[direction] = {
      count: values.count,
      totalWei: String(values.valueWei),
      totalEth: formatWeiToEth(values.valueWei),
    };
  }

  const timeSeries = [...byDay.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => ({
      date: day.date,
      incomingWei: String(day.incomingWei),
      outgoingWei: String(day.outgoingWei),
      internalWei: String(day.internalWei),
      incomingEth: formatWeiToEth(day.incomingWei),
      outgoingEth: formatWeiToEth(day.outgoingWei),
      internalEth: formatWeiToEth(day.internalWei),
    }));

  return {
    walletCount,
    transactionCount,
    flaggedTransactionCount: flaggedCount,
    totalSuccessfulWei: String(totalSuccessfulWei),
    totalSuccessfulEth: formatWeiToEth(totalSuccessfulWei),
    activity,
    recentTransactions: recent.map(transactionDto),
    timeSeries,
  };
}

module.exports = { getDashboardSummary, updateThreshold };
