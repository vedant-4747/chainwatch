jest.mock('axios', () => ({
  get: jest.fn(),
}));

const axios = require('axios');
const { getAddress } = require('ethers');
const request = require('supertest');
const Transaction = require('../src/models/Transaction');
const User = require('../src/models/User');
const Wallet = require('../src/models/Wallet');
const { fetchNormalTransactions } = require('../src/services/etherscanService');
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

async function createUserAgent(email) {
  const agent = request.agent(app);
  const csrfResponse = await agent.get('/api/auth/csrf').set('Origin', origin);
  const response = await agent
    .post('/api/auth/register')
    .set('Origin', origin)
    .set('x-csrf-token', csrfResponse.body.data.csrfToken)
    .send({ email, password: 'StrongPass123' });
  expect(response.status).toBe(201);
  return agent;
}

async function sendMutation(agent, method, path, body) {
  const csrfResponse = await agent.get('/api/auth/csrf').set('Origin', origin);
  const requestBuilder = agent[method](path)
    .set('Origin', origin)
    .set('x-csrf-token', csrfResponse.body.data.csrfToken);
  return body === undefined ? requestBuilder : requestBuilder.send(body);
}

describe('wallet management and transaction synchronization', () => {
  beforeAll(connectTestDatabase);
  beforeEach(async () => {
    await clearTestDatabase();
    axios.get.mockReset();
  });
  afterAll(closeTestDatabase);

  it('creates wallets, prevents duplicates, and enforces ownership', async () => {
    const owner = await createUserAgent('owner@example.com');
    const otherUser = await createUserAgent('other@example.com');

    const created = await sendMutation(owner, 'post', '/api/wallets', {
      address: addressA,
      label: 'Cold wallet',
    });
    expect(created.status).toBe(201);
    expect(created.body.data.wallet.address).toBe(getAddress(addressA));

    const duplicate = await sendMutation(owner, 'post', '/api/wallets', {
      address: addressA,
    });
    expect(duplicate.status).toBe(409);

    const walletId = created.body.data.wallet._id;
    expect((await sendMutation(otherUser, 'patch', `/api/wallets/${walletId}`, {
      label: 'Not mine',
    })).status).toBe(404);
    expect((await sendMutation(otherUser, 'delete', `/api/wallets/${walletId}`)).status).toBe(404);

    const renamed = await sendMutation(owner, 'patch', `/api/wallets/${walletId}`, {
      label: 'Renamed',
    });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data.wallet.label).toBe('Renamed');
    expect((await owner.get('/api/wallets')).body.data.wallets).toHaveLength(1);
  });

  it('deletes only transactions no longer associated with any monitored wallet', async () => {
    const owner = await createUserAgent('cleanup@example.com');
    const first = await sendMutation(owner, 'post', '/api/wallets', { address: addressA });
    const second = await sendMutation(owner, 'post', '/api/wallets', { address: addressB });
    const user = await require('../src/models/User').findOne({ email: 'cleanup@example.com' });
    const [walletA, walletB] = await Wallet.find({ userId: user._id }).sort({ addressLower: 1 });
    const tx = (hash, walletIds) => ({
      userId: user._id,
      walletIds,
      chainId: 1,
      hash: `0x${hash.repeat(64 / hash.length)}`,
      fromAddress: addressA,
      toAddress: addressB,
      valueWei: '1',
      blockNumber: 1,
      timestamp: new Date(),
      status: 'success',
      direction: 'internal',
    });
    await Transaction.create([
      tx('1', [walletA._id]),
      tx('2', [walletA._id, walletB._id]),
    ]);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const deleted = await sendMutation(owner, 'delete', `/api/wallets/${walletA._id}`);
    expect(deleted.status).toBe(200);
    const remaining = await Transaction.find({ userId: user._id });
    expect(remaining).toHaveLength(1);
    expect(remaining[0].walletIds.map(String)).toEqual([String(walletB._id)]);
  });

  it('syncs Etherscan transactions idempotently and flags watched-to-watched transfers', async () => {
    const owner = await createUserAgent('sync@example.com');
    const first = await sendMutation(owner, 'post', '/api/wallets', { address: addressA });
    const second = await sendMutation(owner, 'post', '/api/wallets', { address: addressB });
    const hash = `0x${'a'.repeat(64)}`;
    axios.get.mockResolvedValue({
      data: {
        status: '1',
        result: [{
          hash,
          from: addressA,
          to: addressB,
          value: '15000000000000000000',
          blockNumber: '123',
          timeStamp: '1700000000',
          isError: '0',
          gasUsed: '21000',
        }],
      },
    });

    const walletId = first.body.data.wallet._id;
    const firstSync = await sendMutation(owner, 'post', `/api/wallets/${walletId}/sync`);
    const secondSync = await sendMutation(owner, 'post', `/api/wallets/${walletId}/sync`);

    expect(firstSync.status).toBe(200);
    expect(secondSync.status).toBe(200);
    expect(axios.get).toHaveBeenCalledTimes(2);
    expect(axios.get.mock.calls[0][0]).toBe('https://api.etherscan.io/v2/api');
    expect(axios.get.mock.calls[0][1].params.chainid).toBe(1);

    const user = await require('../src/models/User').findOne({ email: 'sync@example.com' });
    const transactions = await Transaction.find({ userId: user._id });
    expect(transactions).toHaveLength(1);
    expect(transactions[0]).toMatchObject({
      valueWei: '15000000000000000000',
      direction: 'internal',
      isFlagged: true,
    });
    expect(transactions[0].walletIds).toHaveLength(2);
    expect((await Wallet.findById(walletId)).lastSyncedAt).toBeInstanceOf(Date);
    expect(secondSync.body.data.fetchedCount).toBe(1);
  });

  it('does not flag exact-threshold or failed transfers and excludes failures from successful totals', async () => {
    const owner = await createUserAgent('threshold-boundary@example.com');
    const wallet = await sendMutation(owner, 'post', '/api/wallets', { address: addressA });
    const externalAddress = '0x00000000000000000000000000000000000000c3';
    const rawTransaction = (hash, value, isError) => ({
      hash: `0x${hash.repeat(64)}`,
      from: addressA,
      to: externalAddress,
      value: wei(value),
      blockNumber: '124',
      timeStamp: '1700000000',
      isError,
      gasUsed: '21000',
    });
    axios.get.mockResolvedValue({
      data: {
        status: '1',
        result: [
          rawTransaction('c', '10', '0'),
          rawTransaction('d', '12', '1'),
          rawTransaction('e', '12', '0'),
        ],
      },
    });

    const sync = await sendMutation(owner, 'post', `/api/wallets/${wallet.body.data.wallet._id}/sync`);
    expect(sync.status).toBe(200);
    const user = await User.findOne({ email: 'threshold-boundary@example.com' });
    const transactions = await Transaction.find({ userId: user._id });
    expect(transactions).toHaveLength(3);
    expect(transactions.find((item) => item.valueWei === wei('10')).isFlagged).toBe(false);
    expect(transactions.find((item) => item.status === 'failed').isFlagged).toBe(false);
    expect(transactions.find((item) => item.valueWei === wei('12') && item.status === 'success').isFlagged).toBe(true);

    const summary = (await owner.get('/api/dashboard/summary')).body.data;
    expect(summary.totalSuccessfulWei).toBe(wei('22'));
    expect(summary.flaggedTransactionCount).toBe(1);
  });

  it('reports a missing Etherscan key without marking sync successful', async () => {
    const owner = await createUserAgent('no-key@example.com');
    const wallet = await sendMutation(owner, 'post', '/api/wallets', { address: addressA });
    const originalKey = process.env.ETHERSCAN_API_KEY;
    delete process.env.ETHERSCAN_API_KEY;

    try {
      const response = await sendMutation(
        owner,
        'post',
        `/api/wallets/${wallet.body.data.wallet._id}/sync`,
      );
      expect(response.status).toBe(503);
      expect(response.body.error.code).toBe('ETHERSCAN_NOT_CONFIGURED');
      expect((await Wallet.findById(wallet.body.data.wallet._id)).lastSyncedAt).toBeNull();
    } finally {
      process.env.ETHERSCAN_API_KEY = originalKey;
    }
  });

  it('fetches sequential pages and surfaces Etherscan rate-limit and timeout errors', async () => {
    axios.get
      .mockResolvedValueOnce({ data: { status: '1', result: [{ hash: 'first' }, { hash: 'second' }] } })
      .mockResolvedValueOnce({ data: { status: '1', result: [{ hash: 'third' }] } });

    const transactions = await fetchNormalTransactions(addressA, {
      pageSize: 2,
      pageDelayMs: 0,
    });
    expect(transactions.map((transaction) => transaction.hash)).toEqual([
      'first',
      'second',
      'third',
    ]);
    expect(axios.get.mock.calls[0][1].params.page).toBe(1);
    expect(axios.get.mock.calls[1][1].params.page).toBe(2);

    axios.get.mockReset().mockResolvedValueOnce({
      data: { status: '0', result: 'Max rate limit reached' },
    });
    await expect(fetchNormalTransactions(addressA)).rejects.toMatchObject({
      statusCode: 429,
      code: 'ETHERSCAN_RATE_LIMIT',
    });

    axios.get.mockReset().mockRejectedValueOnce({ code: 'ECONNABORTED' });
    await expect(fetchNormalTransactions(addressA)).rejects.toMatchObject({
      statusCode: 504,
      code: 'ETHERSCAN_TIMEOUT',
    });
  });
});
