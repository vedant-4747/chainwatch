const { getAddress } = require('ethers');
const Transaction = require('../models/Transaction');
const Wallet = require('../models/Wallet');
const { fetchNormalTransactions } = require('./etherscanService');
const { parseEthToWei } = require('../utils/ethAmount');
const AppError = require('../utils/AppError');

function normalizeEtherscanTransaction(raw) {
  if (
    !raw ||
    !/^0x[a-fA-F0-9]{64}$/.test(raw.hash || '') ||
    !/^\d+$/.test(String(raw.value)) ||
    !/^\d+$/.test(String(raw.blockNumber)) ||
    !/^\d+$/.test(String(raw.timeStamp)) ||
    !raw.from ||
    !raw.to
  ) {
    throw new AppError('Etherscan returned a malformed transaction', 502, 'ETHERSCAN_INVALID_RESPONSE');
  }

  let fromAddress;
  let toAddress;
  try {
    fromAddress = getAddress(raw.from).toLowerCase();
    toAddress = getAddress(raw.to).toLowerCase();
  } catch (error) {
    throw new AppError('Etherscan returned an invalid transaction address', 502, 'ETHERSCAN_INVALID_RESPONSE');
  }

  return {
    hash: raw.hash.toLowerCase(),
    fromAddress,
    toAddress,
    valueWei: String(raw.value),
    blockNumber: Number(raw.blockNumber),
    timestamp: new Date(Number(raw.timeStamp) * 1000),
    status: String(raw.isError) === '1' ? 'failed' : 'success',
    gasUsed: /^\d+$/.test(String(raw.gasUsed)) ? String(raw.gasUsed) : '0',
  };
}

function mapWalletAssociations(transaction, wallets, thresholdWei) {
  const fromWallet = wallets.find((wallet) => wallet.addressLower === transaction.fromAddress);
  const toWallet = wallets.find((wallet) => wallet.addressLower === transaction.toAddress);
  const walletIds = [];
  for (const wallet of wallets) {
    if (
      wallet.addressLower === transaction.fromAddress ||
      wallet.addressLower === transaction.toAddress
    ) {
      walletIds.push(wallet._id);
    }
  }

  return {
    walletIds,
    direction: fromWallet && toWallet ? 'internal' : fromWallet ? 'outgoing' : toWallet ? 'incoming' : 'none',
    isFlagged:
      transaction.status === 'success' &&
      BigInt(transaction.valueWei) > thresholdWei,
  };
}

async function syncWalletTransactions(userId, walletId) {
  const wallet = await Wallet.findOne({ _id: walletId, userId });
  if (!wallet) {
    throw new AppError('Wallet was not found', 404, 'WALLET_NOT_FOUND');
  }

  const [wallets, user] = await Promise.all([
    Wallet.find({ userId }).select('_id addressLower'),
    require('../models/User').findById(userId).select('thresholdEth'),
  ]);
  if (!user) {
    throw new AppError('User account was not found', 401, 'UNAUTHENTICATED');
  }

  const thresholdWei = parseEthToWei(user.thresholdEth);
  const rawTransactions = await fetchNormalTransactions(wallet.address);
  const operations = rawTransactions.map((raw) => {
    const transaction = normalizeEtherscanTransaction(raw);
    const association = mapWalletAssociations(transaction, wallets, thresholdWei);

    return {
      updateOne: {
        filter: { userId, chainId: 1, hash: transaction.hash },
        update: {
          $set: { ...transaction, ...association },
          $setOnInsert: { userId, chainId: 1 },
        },
        upsert: true,
      },
    };
  });

  for (let start = 0; start < operations.length; start += 500) {
    const batch = operations.slice(start, start + 500);
    try {
      await Transaction.bulkWrite(batch, { ordered: false });
    } catch (error) {
      if (error.code !== 11000 && !error.writeErrors?.some((entry) => entry.code === 11000)) {
        throw error;
      }
      const retries = batch.map((operation) => ({
        updateOne: { ...operation.updateOne, upsert: false },
      }));
      await Transaction.bulkWrite(retries, { ordered: false });
    }
  }

  const lastSyncedAt = new Date();
  await Wallet.updateOne({ _id: wallet._id, userId }, { $set: { lastSyncedAt } });
  return {
    fetchedCount: rawTransactions.length,
    lastSyncedAt,
  };
}

module.exports = {
  mapWalletAssociations,
  normalizeEtherscanTransaction,
  syncWalletTransactions,
};
