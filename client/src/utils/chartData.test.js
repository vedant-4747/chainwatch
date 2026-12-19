import assert from 'node:assert/strict'
import test from 'node:test'
import { fillTimeSeriesDates, getChartTooltipValue, sumEthValues } from './chartData.js'
import { formatEthAboveThreshold } from './format.js'

test('uses the matching ETH value for each chart series tooltip', () => {
  const payload = {
    incomingEth: '18.2',
    outgoingEth: '0',
    internalEth: '1.25',
  }

  assert.equal(getChartTooltipValue({ dataKey: 'incoming', value: 18.2, payload }), '18.2')
  assert.equal(getChartTooltipValue({ dataKey: 'outgoing', value: 0, payload }), '0')
  assert.equal(getChartTooltipValue({ dataKey: 'internal', value: 1.25, payload }), '1.25')
})

test('fills absent dates with zeroes while retaining exact tooltip amounts', () => {
  const result = fillTimeSeriesDates([
    { date: '2026-12-18', incomingEth: '0.125', outgoingEth: '0', internalEth: '2' },
  ], 3, new Date('2026-12-19T14:00:00.000Z'))

  assert.deepEqual(result.map((day) => day.date), ['2026-12-17', '2026-12-18', '2026-12-19'])
  assert.deepEqual(
    result.map(({ incoming, outgoing, internal }) => [incoming, outgoing, internal]),
    [[0, 0, 0], [0.125, 0, 2], [0, 0, 0]],
  )
  assert.equal(result[1].incomingEth, '0.125')
})

test('anchors demo chart ranges to the latest demo date', () => {
  const result = fillTimeSeriesDates([], 7, '2026-12-19')
  assert.equal(result[0].date, '2026-12-13')
  assert.equal(result[6].date, '2026-12-19')
})

test('formats alert excess precisely and leaves threshold-equal amounts unflagged', () => {
  assert.equal(formatEthAboveThreshold('12.5', '10'), '2.5')
  assert.equal(formatEthAboveThreshold('10', '10'), '')
  assert.equal(formatEthAboveThreshold('1.000000000000000001', '1'), '0.000000000000000001')
})

test('sums chart totals without floating-point precision loss', () => {
  assert.equal(sumEthValues(['0.1', '0.2', '0.000000000000000001']), '0.300000000000000001')
})
