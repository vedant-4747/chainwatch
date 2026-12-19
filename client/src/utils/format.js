export function shortAddress(address = '') {
  return address.length > 14 ? `${address.slice(0, 7)}…${address.slice(-5)}` : address
}

export function formatEth(value = '0') {
  const [whole, fraction = ''] = String(value).split('.')
  const groupedWhole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  const trimmedFraction = fraction.replace(/0+$/, '')
  return trimmedFraction ? `${groupedWhole}.${trimmedFraction}` : groupedWhole
}

export function formatEthAboveThreshold(value, threshold) {
  const toWei = (amount) => {
    const normalized = String(amount)
    if (!/^(?:0|[1-9]\d*)(?:\.\d{1,18})?$/.test(normalized)) return null
    const [whole, fraction = ''] = normalized.split('.')
    return BigInt(whole) * (10n ** 18n) + BigInt(fraction.padEnd(18, '0') || '0')
  }
  const valueWei = toWei(value)
  const thresholdWei = toWei(threshold)
  if (valueWei == null || thresholdWei == null || valueWei <= thresholdWei) return ''

  const difference = valueWei - thresholdWei
  const whole = difference / (10n ** 18n)
  const fraction = (difference % (10n ** 18n)).toString().padStart(18, '0').replace(/0+$/, '')
  return formatEth(fraction ? `${whole}.${fraction}` : String(whole))
}

export function formatDate(value, options = {}) {
  if (!value) return 'Never'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    ...options,
  }).format(date)
}

export function formatCompactDate(value) {
  if (!value) return ''
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value))
}

export function isEthereumAddress(value) {
  return /^0x[a-fA-F0-9]{40}$/.test(value.trim())
}
