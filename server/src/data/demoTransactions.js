const { parseEthToWei } = require('../utils/ethAmount');

const demoWallets = [
  { id: 'demo-wallet-1', address: '0x1111111111111111111111111111111111111111', label: 'Treasury' },
  { id: 'demo-wallet-2', address: '0x2222222222222222222222222222222222222222', label: 'Operations' },
  { id: 'demo-wallet-3', address: '0x3333333333333333333333333333333333333333', label: 'Cold storage' },
];

const definitions = [
  { hash: 'a', from: '0x4444444444444444444444444444444444444444', to: demoWallets[0].address, eth: '2.45', direction: 'incoming', daysAgo: 0 },
  { hash: 'b', from: demoWallets[0].address, to: '0x5555555555555555555555555555555555555555', eth: '0.82', direction: 'outgoing', daysAgo: 1 },
  { hash: 'c', from: demoWallets[1].address, to: demoWallets[2].address, eth: '12.5', direction: 'internal', daysAgo: 2 },
  { hash: 'd', from: '0x6666666666666666666666666666666666666666', to: demoWallets[1].address, eth: '18.2', direction: 'incoming', daysAgo: 3 },
  { hash: 'e', from: demoWallets[2].address, to: '0x7777777777777777777777777777777777777777', eth: '4.1', direction: 'outgoing', daysAgo: 4 },
  { hash: 'f', from: demoWallets[0].address, to: demoWallets[1].address, eth: '0.3', direction: 'internal', daysAgo: 6 },
  { hash: '1', from: '0x8888888888888888888888888888888888888888', to: demoWallets[2].address, eth: '25', direction: 'incoming', daysAgo: 7, status: 'failed' },
];

const demoTransactions = definitions.map((item, index) => {
  const timestamp = new Date(Date.now() - item.daysAgo * 24 * 60 * 60 * 1000);
  const valueWei = parseEthToWei(item.eth).toString();
  const walletIds = demoWallets
    .filter((wallet) => wallet.address === item.from || wallet.address === item.to)
    .map((wallet) => wallet.id);

  return {
    id: `demo-transaction-${index + 1}`,
    hash: `0x${item.hash.repeat(64)}`,
    fromAddress: item.from,
    toAddress: item.to,
    valueWei,
    valueEth: item.eth,
    blockNumber: 21000000 - item.daysAgo * 100,
    timestamp: timestamp.toISOString(),
    status: item.status || 'success',
    direction: item.direction,
    isFlagged: (item.status || 'success') === 'success' && BigInt(valueWei) > parseEthToWei('10'),
    walletIds,
    synthetic: true,
    source: 'demo',
  };
});

module.exports = { demoTransactions, demoWallets };
