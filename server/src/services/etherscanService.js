const axios = require('axios');
const { getEnv } = require('../config/env');
const AppError = require('../utils/AppError');

const ETHERSCAN_V2_URL = 'https://api.etherscan.io/v2/api';
const PAGE_SIZE = 10000;
const MAX_PAGES = 1000;
const REQUEST_TIMEOUT_MS = 15000;
const PAGE_DELAY_MS = 350;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function providerError(message) {
  const normalized = String(message).toLowerCase();
  if (normalized.includes('rate limit') || normalized.includes('max rate')) {
    return new AppError('Etherscan rate limit reached; retry later', 429, 'ETHERSCAN_RATE_LIMIT');
  }
  return new AppError('Etherscan rejected the transaction request', 502, 'ETHERSCAN_ERROR');
}

async function fetchNormalTransactions(
  address,
  { pageSize = PAGE_SIZE, maxPages = MAX_PAGES, pageDelayMs = PAGE_DELAY_MS } = {},
) {
  const { etherscanApiKey } = getEnv();
  if (!etherscanApiKey) {
    throw new AppError('Etherscan API key is not configured', 503, 'ETHERSCAN_NOT_CONFIGURED');
  }

  const transactions = [];
  for (let page = 1; page <= maxPages; page += 1) {
    if (page > 1 && pageDelayMs > 0) await wait(pageDelayMs);

    let response;
    try {
      response = await axios.get(ETHERSCAN_V2_URL, {
        timeout: REQUEST_TIMEOUT_MS,
        params: {
          chainid: 1,
          module: 'account',
          action: 'txlist',
          address,
          startblock: 0,
          endblock: 99999999,
          page,
          offset: pageSize,
          sort: 'asc',
          apikey: etherscanApiKey,
        },
      });
    } catch (error) {
      if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
        throw new AppError('Etherscan request timed out', 504, 'ETHERSCAN_TIMEOUT');
      }
      if (error.response && error.response.status === 429) {
        throw new AppError('Etherscan rate limit reached; retry later', 429, 'ETHERSCAN_RATE_LIMIT');
      }
      throw new AppError('Unable to reach Etherscan', 502, 'ETHERSCAN_UNAVAILABLE');
    }

    const payload = response.data;
    const result = payload && payload.result;
    if (String(payload && payload.status) === '0') {
      if (typeof result === 'string' && /no transactions found/i.test(result)) {
        return transactions;
      }
      throw providerError(result || (payload && payload.message));
    }
    if (!Array.isArray(result)) {
      throw new AppError('Etherscan returned an invalid response', 502, 'ETHERSCAN_INVALID_RESPONSE');
    }

    transactions.push(...result);
    if (result.length < pageSize) return transactions;
  }

  throw new AppError('Etherscan pagination limit reached', 502, 'ETHERSCAN_PAGE_LIMIT');
}

module.exports = {
  ETHERSCAN_V2_URL,
  fetchNormalTransactions,
  PAGE_SIZE,
};
