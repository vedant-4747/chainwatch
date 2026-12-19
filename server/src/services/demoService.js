const { demoTransactions, demoWallets } = require('../data/demoTransactions');
const { formatWeiToEth } = require('../utils/ethAmount');
const AppError = require('../utils/AppError');

function getDemoTransactions(filters = {}) {
  let results = [...demoTransactions];

  if (filters.search) {
    const search = String(filters.search).slice(0, 100).toLowerCase();
    results = results.filter((transaction) =>
      [transaction.hash, transaction.fromAddress, transaction.toAddress]
        .some((value) => value.toLowerCase().includes(search)),
    );
  }
  if (filters.status) results = results.filter((item) => item.status === filters.status);
  if (filters.direction) results = results.filter((item) => item.direction === filters.direction);
  if (filters.flagged !== undefined) {
    results = results.filter((item) => item.isFlagged === (filters.flagged === 'true'));
  }
  if (filters.walletId) {
    if (!demoWallets.some((wallet) => wallet.id === filters.walletId)) {
      throw new AppError('Demo wallet was not found', 404, 'WALLET_NOT_FOUND');
    }
    results = results.filter((item) => item.walletIds.includes(filters.walletId));
  }

  const from = filters.from ? new Date(filters.from) : undefined;
  const to = filters.to ? new Date(filters.to) : undefined;
  if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
    throw new AppError('Date filters must be valid dates', 400, 'INVALID_FILTER');
  }
  if (from && to && from > to) {
    throw new AppError('from must not be later than to', 400, 'INVALID_FILTER');
  }
  if (from) results = results.filter((item) => new Date(item.timestamp) >= from);
  if (to) results = results.filter((item) => new Date(item.timestamp) <= to);

  results.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  const page = Math.max(1, Number(filters.page || 1));
  const limit = Math.min(100, Math.max(1, Number(filters.limit || 25)));
  const start = (page - 1) * limit;
  return {
    transactions: results.slice(start, start + limit),
    pagination: { page, limit, total: results.length, totalPages: Math.ceil(results.length / limit) },
  };
}

function getDemoDashboard() {
  const successful = demoTransactions.filter((item) => item.status === 'success');
  const activity = {
    incoming: { count: 0, valueWei: 0n },
    outgoing: { count: 0, valueWei: 0n },
    internal: { count: 0, valueWei: 0n },
  };
  const byDay = new Map();
  let totalSuccessfulWei = 0n;

  for (const transaction of successful) {
    const valueWei = BigInt(transaction.valueWei);
    totalSuccessfulWei += valueWei;
    activity[transaction.direction].count += 1;
    activity[transaction.direction].valueWei += valueWei;
    const date = transaction.timestamp.slice(0, 10);
    if (!byDay.has(date)) byDay.set(date, { date, incoming: 0n, outgoing: 0n, internal: 0n });
    byDay.get(date)[transaction.direction] += valueWei;
  }

  for (const values of Object.values(activity)) {
    values.totalWei = String(values.valueWei);
    values.totalEth = formatWeiToEth(values.valueWei);
    delete values.valueWei;
  }

  const timeSeries = [...byDay.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => ({
      date: day.date,
      incomingEth: formatWeiToEth(day.incoming),
      outgoingEth: formatWeiToEth(day.outgoing),
      internalEth: formatWeiToEth(day.internal),
    }));

  return {
    synthetic: true,
    source: 'demo',
    walletCount: demoWallets.length,
    wallets: demoWallets,
    transactionCount: demoTransactions.length,
    flaggedTransactionCount: demoTransactions.filter((item) => item.isFlagged).length,
    totalSuccessfulWei: String(totalSuccessfulWei),
    totalSuccessfulEth: formatWeiToEth(totalSuccessfulWei),
    activity,
    recentTransactions: [...demoTransactions]
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 10),
    timeSeries,
  };
}

module.exports = { getDemoDashboard, getDemoTransactions };
