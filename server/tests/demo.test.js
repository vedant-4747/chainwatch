const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');
const { formatWeiToEth, parseEthToWei } = require('../src/utils/ethAmount');

const dayOf = (transaction) => transaction.timestamp.slice(0, 10);

describe('isolated synthetic demo API', () => {
  it('serves a deterministic, internally consistent 30-day dataset without a database connection', async () => {
    expect(mongoose.connection.readyState).toBe(0);

    const dashboardResponse = await request(app).get('/api/demo/dashboard').expect(200);
    const dashboard = dashboardResponse.body.data;
    expect(dashboard).toMatchObject({
      synthetic: true,
      source: 'demo',
      thresholdEth: '10',
      walletCount: 5,
      transactionCount: 80,
    });
    expect(new Set(dashboard.wallets.map((wallet) => wallet.label)).size).toBe(5);
    expect(new Set(dashboard.wallets.map((wallet) => wallet.address)).size).toBe(5);
    expect(dashboard.wallets.every((wallet) => /^0x[a-f0-9]{40}$/.test(wallet.address))).toBe(true);

    const response = await request(app)
      .get('/api/demo/transactions?limit=100')
      .expect(200);
    const { transactions, pagination, thresholdEth } = response.body.data;
    expect(thresholdEth).toBe('10');
    expect(pagination).toMatchObject({ page: 1, limit: 100, total: 80, totalPages: 1 });
    expect(transactions).toHaveLength(80);
    expect(new Set(transactions.map((transaction) => transaction.hash)).size).toBe(80);
    expect(transactions.every((transaction) => (
      /^0x[a-f0-9]{64}$/.test(transaction.hash)
      && /^0x[a-f0-9]{40}$/.test(transaction.fromAddress)
      && /^0x[a-f0-9]{40}$/.test(transaction.toAddress)
      && transaction.synthetic
      && transaction.source === 'demo'
    ))).toBe(true);

    const dates = [...new Set(transactions.map(dayOf))].sort();
    expect(dates).toHaveLength(30);
    expect(dates[0]).toBe('2026-11-20');
    expect(dates[29]).toBe('2026-12-19');
    expect(new Set(transactions.map((transaction) => transaction.direction))).toEqual(
      new Set(['incoming', 'outgoing', 'internal']),
    );
    expect(new Set(transactions.map((transaction) => transaction.status))).toEqual(
      new Set(['success', 'failed', 'pending']),
    );

    const thresholdTransactions = transactions.filter((transaction) => transaction.valueEth === thresholdEth);
    expect(thresholdTransactions.length).toBeGreaterThan(0);
    expect(thresholdTransactions.every((transaction) => !transaction.isFlagged)).toBe(true);
    expect(transactions.some((transaction) => transaction.status === 'failed')).toBe(true);
    expect(transactions.filter((transaction) => transaction.isFlagged).length).toBeGreaterThan(5);
    expect(transactions.some((transaction) => transaction.valueEth === '0.08')).toBe(true);
    expect(transactions.some((transaction) => transaction.valueEth === '25')).toBe(true);
    expect(transactions.every((transaction) => (
      transaction.isFlagged === (
        transaction.status === 'success'
        && BigInt(transaction.valueWei) > parseEthToWei(thresholdEth)
      )
    ))).toBe(true);

    const successful = transactions.filter((transaction) => transaction.status === 'success');
    const totalSuccessfulWei = successful.reduce(
      (total, transaction) => total + BigInt(transaction.valueWei),
      0n,
    );
    expect(dashboard.totalSuccessfulWei).toBe(String(totalSuccessfulWei));
    expect(dashboard.totalSuccessfulEth).toBe(formatWeiToEth(totalSuccessfulWei));
    expect(dashboard.flaggedTransactionCount).toBe(transactions.filter((item) => item.isFlagged).length);
    expect(dashboard.timeSeries).toHaveLength(30);

    for (const wallet of dashboard.wallets) {
      const related = transactions.filter((transaction) => transaction.walletIds.includes(wallet.id));
      expect(wallet.transactionCount).toBe(related.length);
      expect(wallet.flaggedTransactionCount).toBe(related.filter((transaction) => transaction.isFlagged).length);
    }

    for (const direction of ['incoming', 'outgoing', 'internal']) {
      const directionTransactions = successful.filter((transaction) => transaction.direction === direction);
      const directionWei = directionTransactions.reduce(
        (total, transaction) => total + BigInt(transaction.valueWei),
        0n,
      );
      expect(dashboard.activity[direction]).toMatchObject({
        count: directionTransactions.length,
        totalWei: String(directionWei),
        totalEth: formatWeiToEth(directionWei),
      });
    }

    for (const day of dashboard.timeSeries) {
      const dayTransactions = successful.filter((transaction) => dayOf(transaction) === day.date);
      for (const direction of ['incoming', 'outgoing', 'internal']) {
        const totalWei = dayTransactions
          .filter((transaction) => transaction.direction === direction)
          .reduce((total, transaction) => total + BigInt(transaction.valueWei), 0n);
        expect(day[`${direction}Wei`]).toBe(String(totalWei));
        expect(day[`${direction}Eth`]).toBe(formatWeiToEth(totalWei));
      }
    }

    const decemberSixteenth = dashboard.timeSeries.find((day) => day.date === '2026-12-16');
    expect(decemberSixteenth).toMatchObject({
      incomingEth: '18.2',
      outgoingEth: '0',
      internalEth: '0',
    });

    const internal = await request(app)
      .get('/api/demo/transactions?direction=internal&flagged=false&limit=1')
      .expect(200);
    expect(internal.body.data.transactions).toHaveLength(1);
    expect(internal.body.data.transactions[0]).toMatchObject({
      direction: 'internal',
      isFlagged: false,
      synthetic: true,
    });

    const finalPage = await request(app)
      .get('/api/demo/transactions?page=4&limit=25')
      .expect(200);
    expect(finalPage.body.data.pagination).toMatchObject({ page: 4, total: 80, totalPages: 4 });
    expect(finalPage.body.data.transactions).toHaveLength(5);

    const repeated = await request(app).get('/api/demo/transactions?limit=100').expect(200);
    expect(repeated.body.data.transactions.map((transaction) => transaction.hash))
      .toEqual(transactions.map((transaction) => transaction.hash));
    expect(mongoose.connection.readyState).toBe(0);
  });
});
