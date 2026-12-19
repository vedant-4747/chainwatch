import { formatEth } from './format.js'

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000

export function getChartTooltipValue(item) {
  return item?.payload?.[`${item.dataKey}Eth`] ?? String(item?.value ?? '0')
}

export function fillTimeSeriesDates(timeSeries, days, now = new Date()) {
  const endDate = typeof now === 'string'
    ? new Date(`${now}T00:00:00.000Z`).getTime()
    : Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const dataByDate = new Map(timeSeries.map((item) => [item.date, item]))

  return Array.from({ length: days }, (_, index) => {
    const date = new Date(endDate - (days - index - 1) * DAY_IN_MILLISECONDS)
      .toISOString()
      .slice(0, 10)
    const item = dataByDate.get(date) || {}
    return {
      ...item,
      date,
      incoming: Number(item.incomingEth || 0),
      outgoing: Number(item.outgoingEth || 0),
      internal: Number(item.internalEth || 0),
    }
  })
}

export function sumEthValues(values) {
  const totalWei = values.reduce((total, amount) => {
    const [whole, fraction = ''] = String(amount).split('.')
    return total + BigInt(whole) * (10n ** 18n) + BigInt(fraction.padEnd(18, '0') || '0')
  }, 0n)
  const whole = totalWei / (10n ** 18n)
  const fraction = (totalWei % (10n ** 18n)).toString().padStart(18, '0').replace(/0+$/, '')
  return formatEth(fraction ? `${whole}.${fraction}` : String(whole))
}
