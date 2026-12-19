const WEI_PER_ETH = 10n ** 18n;

function parseEthToWei(value) {
  const normalized = String(value);
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/.test(normalized)) {
    throw new TypeError('ETH amount must be a non-negative decimal with up to 18 places');
  }

  const [whole, fraction = ''] = normalized.split('.');
  return BigInt(whole) * WEI_PER_ETH + BigInt(fraction.padEnd(18, '0') || '0');
}

function formatWeiToEth(valueWei) {
  const value = BigInt(valueWei);
  const whole = value / WEI_PER_ETH;
  const fraction = (value % WEI_PER_ETH).toString().padStart(18, '0').replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : String(whole);
}

module.exports = { formatWeiToEth, parseEthToWei, WEI_PER_ETH };
