const request = require('supertest');
const Transaction = require('../src/models/Transaction');
const Wallet = require('../src/models/Wallet');
const {
  clearTestDatabase,
  closeTestDatabase,
  connectTestDatabase,
} = require('./dbHelper');
const app = require('../src/app');

const origin = 'http://localhost:5173';
const addressA = '0x00000000000000000000000000000000000000a1';
const addressB = '0x00000000000000000000000000000000000000b2';
const wei = (eth) => String(BigInt(eth) * (10n ** 18n));

async function createUser(email = 'dashboard@example.com') {
  const agent = request.agent(app);
  const csrf = await agent.get('/api/auth/csrf').set('Origin', origin);
  const response = await agent
    .post('/api/auth/register')
    .set('Origin', origin)
    .set('x-csrf-token', csrf.body.data.csrfToken)
    .send({ email, password: 'StrongPass123' });
  expect(response.status).toBe(201);
  return agent;
}

async function mutate(agent, method, path, body) {
  const csrf = await agent.get('/api/auth/csrf').set('Origin', origin);
  const operation = agent[method](path)
    .set('Origin', origin)
    .set('x-csrf-token', csrf.body.data.csrfToken);
  return body === undefined ? operation : operation.send(body);
}

describe('transaction queries, threshold, and dashboard aggregation', () => {
  beforeAll(connectTestDatabase);
  beforeEach(clearTestDatabase);
  afterAll(closeTestDatabase);

  it('filters transactions, recalculates flags and counts internal transfers once', async () => {
    const agent = await createUser();
    const userId = (await agent.get('/api/auth/me')).body.data.user.id;
    const walletA = await Wallet.create({
      userId,
      address: addressA,
      addressLower: addressA.toLowerCase(),
      label: 'A',
    });
    const walletB = await Wallet.create({
      userId,
      address: addressB,
      addressLower: addressB.toLowerCase(),
      label: 'B',
    });
    const timestamp = new Date('2025-01-15T12:00:00.000Z');
    const transaction = (hash, from, to, value, direction, status = 'success') => ({
      userId,
      walletIds: [walletA._id, walletB._id],
      chainId: 1,
      hash: `0x${hash.repeat(64 / hash.length)}`,
      fromAddress: from,
      toAddress: to,
      valueWei: wei(value),
      blockNumber: 100,
      timestamp,
      status,
      direction,
      isFlagged: status === 'success' && BigInt(value) > 10n,
    });

    await Transaction.create([
      transaction('1', addressB, addressA, '2', 'incoming'),
      transaction('2', addressA, addressB, '3', 'outgoing'),
      transaction('3', addressA, addressB, '12', 'internal'),
      transaction('4', addressB, addressA, '20', 'incoming', 'failed'),
    ]);

    const summaryResponse = await agent.get('/api/dashboard/summary');
    expect(summaryResponse.status).toBe(200);
    expect(summaryResponse.body.data).toMatchObject({
      walletCount: 2,
      transactionCount: 4,
      flaggedTransactionCount: 1,
      totalSuccessfulWei: wei('17'),
      totalSuccessfulEth: '17',
    });
    expect(summaryResponse.body.data.activity).toMatchObject({
      incoming: { count: 1, totalEth: '2' },
      outgoing: { count: 1, totalEth: '3' },
      internal: { count: 1, totalEth: '12' },
    });
    expect(summaryResponse.body.data.timeSeries).toHaveLength(1);

    const filtered = await agent
      .get('/api/transactions?direction=internal&from=2025-01-15&to=2025-01-16&limit=1')
      .expect(200);
    expect(filtered.body.data.pagination.total).toBe(1);
    expect(filtered.body.data.transactions[0].valueEth).toBe('12');

    const threshold = await mutate(agent, 'patch', '/api/settings/threshold', {
      thresholdEth: '1',
    });
    expect(threshold.status).toBe(200);
    const flagged = await agent.get('/api/transactions?flagged=true');
    expect(flagged.body.data.pagination.total).toBe(3);
    expect((await agent.get('/api/dashboard/summary')).body.data.flaggedTransactionCount).toBe(3);

    const invalidThreshold = await mutate(agent, 'patch', '/api/settings/threshold', {
      thresholdEth: '1.0000000000000000001',
    });
    expect(invalidThreshold.status).toBe(400);
  });

  it('isolates wallet, transaction and dashboard reads between authenticated users', async () => {
    const owner = await createUser('isolation-owner@example.com');
    const otherUser = await createUser('isolation-other@example.com');
    const ownerId = (await owner.get('/api/auth/me')).body.data.user.id;
    const otherUserId = (await otherUser.get('/api/auth/me')).body.data.user.id;
    const ownerWallet = await Wallet.create({
      userId: ownerId,
      address: addressA,
      addressLower: addressA.toLowerCase(),
      label: 'Owner wallet',
    });
    const otherWallet = await Wallet.create({
      userId: otherUserId,
      address: addressB,
      addressLower: addressB.toLowerCase(),
      label: 'Other wallet',
    });
    const timestamp = new Date('2025-02-01T12:00:00.000Z');
    const transaction = (userId, walletId, hash, fromAddress) => ({
      userId,
      walletIds: [walletId],
      chainId: 1,
      hash: `0x${hash.repeat(64)}`,
      fromAddress,
      toAddress: '0x00000000000000000000000000000000000000c3',
      valueWei: wei('2'),
      blockNumber: 200,
      timestamp,
      status: 'success',
      direction: 'outgoing',
      isFlagged: false,
    });
    await Transaction.create([
      transaction(ownerId, ownerWallet._id, 'a', addressA),
      transaction(otherUserId, otherWallet._id, 'b', addressB),
    ]);

    const [ownerWallets, otherWallets, ownerTransactions, otherTransactions] = await Promise.all([
      owner.get('/api/wallets'),
      otherUser.get('/api/wallets'),
      owner.get('/api/transactions?limit=100'),
      otherUser.get('/api/transactions?limit=100'),
    ]);
    expect(ownerWallets.body.data.wallets.map((wallet) => wallet.label)).toEqual(['Owner wallet']);
    expect(otherWallets.body.data.wallets.map((wallet) => wallet.label)).toEqual(['Other wallet']);
    expect(ownerTransactions.body.data.pagination.total).toBe(1);
    expect(ownerTransactions.body.data.transactions[0].hash).toBe(`0x${'a'.repeat(64)}`);
    expect(otherTransactions.body.data.pagination.total).toBe(1);
    expect(otherTransactions.body.data.transactions[0].hash).toBe(`0x${'b'.repeat(64)}`);
    expect((await owner.get('/api/dashboard/summary')).body.data).toMatchObject({
      walletCount: 1,
      transactionCount: 1,
      totalSuccessfulEth: '2',
    });
    expect((await otherUser.get('/api/dashboard/summary')).body.data).toMatchObject({
      walletCount: 1,
      transactionCount: 1,
      totalSuccessfulEth: '2',
    });
  });
});
