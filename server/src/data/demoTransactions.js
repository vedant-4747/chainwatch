const { parseEthToWei } = require('../utils/ethAmount');

const DEMO_THRESHOLD_ETH = '10';
const DEMO_END_DATE = '2026-12-19T00:00:00.000Z';

const demoWallets = [
  { id: 'demo-wallet-1', address: '0x1111111111111111111111111111111111111111', label: 'Treasury' },
  { id: 'demo-wallet-2', address: '0x2222222222222222222222222222222222222222', label: 'Operations' },
  { id: 'demo-wallet-3', address: '0x3333333333333333333333333333333333333333', label: 'Cold storage' },
  { id: 'demo-wallet-4', address: '0x4444444444444444444444444444444444444444', label: 'DeFi reserve' },
  { id: 'demo-wallet-5', address: '0x5555555555555555555555555555555555555555', label: 'Grants' },
];

const amountsEth = [
  '0.08',
  '0.25',
  '0.75',
  '1.2',
  '2.45',
  '3.8',
  '4.1',
  '6.5',
  '9.99',
  '10',
  '10.25',
  '12.5',
  '18.2',
  '25',
];
const directions = ['incoming', 'outgoing', 'internal'];
const daysAgoByTransaction = Array.from({ length: 30 }, (_, day) => day).filter((day) => day !== 3);
const thresholdWei = parseEthToWei(DEMO_THRESHOLD_ETH);
const demoEndDate = new Date(DEMO_END_DATE);

const demoTransactions = Array.from({ length: 80 }, (_, index) => {
  const direction = directions[index % directions.length];
  const fromWallet = direction === 'incoming' ? null : demoWallets[index % demoWallets.length];
  const toWallet = direction === 'outgoing'
    ? null
    : demoWallets[(index + (direction === 'internal' ? 1 : 0)) % demoWallets.length];
  const externalAddress = `0x${BigInt(index + 1).toString(16).padStart(40, '0')}`;
  const fromAddress = fromWallet?.address || externalAddress;
  const toAddress = toWallet?.address || externalAddress;
  const valueEth = index === 0 ? '18.2' : amountsEth[(index * 5 + Math.floor(index / 3)) % amountsEth.length];
  const valueWei = parseEthToWei(valueEth).toString();
  const status = index === 0
    ? 'success'
    : index % 19 === 0
      ? 'pending'
      : index % 9 === 4
        ? 'failed'
        : 'success';
  const daysAgo = index === 0 ? 3 : daysAgoByTransaction[(index - 1) % daysAgoByTransaction.length];
  const timestamp = new Date(Date.UTC(
    demoEndDate.getUTCFullYear(),
    demoEndDate.getUTCMonth(),
    demoEndDate.getUTCDate() - daysAgo,
    index % 2,
    (index * 17) % 60,
  ));
  const walletIds = [fromWallet, toWallet].filter(Boolean).map((wallet) => wallet.id);

  return {
    id: `demo-transaction-${index + 1}`,
    hash: `0x${BigInt(index + 1).toString(16).padStart(64, '0')}`,
    fromAddress,
    toAddress,
    valueWei,
    valueEth,
    blockNumber: 21000000 - daysAgo * 7200 - index,
    timestamp: timestamp.toISOString(),
    status,
    direction,
    isFlagged: status === 'success' && BigInt(valueWei) > thresholdWei,
    walletIds,
    synthetic: true,
    source: 'demo',
  };
});

module.exports = {
  DEMO_END_DATE,
  DEMO_THRESHOLD_ETH,
  demoTransactions,
  demoWallets,
};
