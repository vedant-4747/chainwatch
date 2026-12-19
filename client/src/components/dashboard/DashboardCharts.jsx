import { useMemo, useState } from 'react'
import { Activity, ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, EmptyState, Skeleton } from '../ui'
import { fillTimeSeriesDates, getChartTooltipValue, sumEthValues } from '../../utils/chartData'
import { formatCompactDate, formatEth } from '../../utils/format'

const chartRanges = [7, 14, 30]

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((item) => (
    <span key={item.dataKey}><i style={{ background: item.color }} />{item.name}: {formatEth(getChartTooltipValue(item))} ETH</span>
  ))}</div>
}

function CountTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{payload[0].name}</strong><span>{payload[0].value} transactions</span></div>
}

function formatAxisEth(value) {
  return `${formatEth(String(value))} ETH`
}

function ActivityTotals({ totals }) {
  return (
    <div className="chart-legend activity-totals" aria-label="Successful transfer totals">
      <span><i className="legend-cyan" /> Incoming <strong>{totals.incoming} ETH</strong></span>
      <span><i className="legend-green" /> Outgoing <strong>{totals.outgoing} ETH</strong></span>
      <span><i className="legend-amber" /> Internal <strong>{totals.internal} ETH</strong></span>
    </div>
  )
}

export default function DashboardCharts({ summary, loading, timeSeries, flagged, normal, demo }) {
  const [rangeDays, setRangeDays] = useState(30)
  const chartEndDate = demo && timeSeries.length ? timeSeries[timeSeries.length - 1].date : undefined
  const chartData = useMemo(
    () => fillTimeSeriesDates(timeSeries, rangeDays, chartEndDate),
    [chartEndDate, rangeDays, timeSeries],
  )
  const activity = summary?.activity
  const chartTotals = useMemo(() => ({
    incoming: sumEthValues(chartData.map((day) => day.incomingEth || '0')),
    outgoing: sumEthValues(chartData.map((day) => day.outgoingEth || '0')),
    internal: sumEthValues(chartData.map((day) => day.internalEth || '0')),
  }), [chartData])
  const hasTransferActivity = activity
    && activity.incoming.count + activity.outgoing.count + activity.internal.count > 0

  return (
    <div className="dashboard-grid">
      <Card className="chart-panel">
        <div className="panel-heading">
          <div><h2>Transaction activity</h2><p>Successful transfers · last {rangeDays} days · failed excluded</p></div>
          <div className="chart-range-control" role="group" aria-label="Transaction activity date range">
            {chartRanges.map((days) => <button key={days} type="button" aria-pressed={rangeDays === days} className={rangeDays === days ? 'range-active' : ''} onClick={() => setRangeDays(days)}>{days}D</button>)}
          </div>
        </div>
        {loading ? <Skeleton className="chart-skeleton" /> : timeSeries.length ? (
          <>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                  <defs><linearGradient id="incomingFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity=".24" /><stop offset="100%" stopColor="#22d3ee" stopOpacity="0" /></linearGradient></defs>
                  <CartesianGrid stroke="#243044" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={formatCompactDate} tick={{ fill: '#9aa7b8', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={18} />
                  <YAxis tickFormatter={formatAxisEth} tick={{ fill: '#9aa7b8', fontSize: 10 }} axisLine={false} tickLine={false} width={57} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="incoming" name="Incoming" stroke="#22d3ee" fill="url(#incomingFill)" strokeWidth={2} />
                  <Area type="monotone" dataKey="outgoing" name="Outgoing" stroke="#34d399" fill="transparent" strokeWidth={2} />
                  <Area type="monotone" dataKey="internal" name="Internal" stroke="#fbbf24" fill="transparent" strokeWidth={1.5} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <ActivityTotals totals={chartTotals} />
            <p className="chart-footnote">Internal transfers are shown separately; they are not included in incoming or outgoing totals.</p>
          </>
        ) : <EmptyState icon={Activity} title="No activity to chart" description="Synchronize a wallet to populate transaction history." />}
      </Card>
      <Card className="chart-panel mix-panel">
        <div className="panel-heading"><div><h2>Transfer mix</h2><p>All-history successful ETH by direction</p></div></div>
        {loading ? <Skeleton className="chart-skeleton" /> : hasTransferActivity ? (
          <>
            <div className="mix-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { direction: 'Incoming', amount: Number(activity.incoming.totalEth || 0), amountEth: activity.incoming.totalEth || '0' },
                  { direction: 'Outgoing', amount: Number(activity.outgoing.totalEth || 0), amountEth: activity.outgoing.totalEth || '0' },
                ]} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                  <CartesianGrid stroke="#243044" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="direction" tick={{ fill: '#b0bdcd', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={formatAxisEth} tick={{ fill: '#9aa7b8', fontSize: 10 }} axisLine={false} tickLine={false} width={57} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="amount" name="Total" radius={[5, 5, 0, 0]}>{['#22d3ee', '#34d399'].map((color) => <Cell key={color} fill={color} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="activity-stats">
              <span><ArrowDownLeft size={14} /> Incoming <strong>{activity.incoming.count} · {formatEth(activity.incoming.totalEth)} ETH</strong></span>
              <span><ArrowUpRight size={14} /> Outgoing <strong>{activity.outgoing.count} · {formatEth(activity.outgoing.totalEth)} ETH</strong></span>
              <span><ArrowLeftRight size={14} /> Internal <strong>{activity.internal.count} · {formatEth(activity.internal.totalEth)} ETH</strong></span>
            </div>
          </>
        ) : <EmptyState icon={ArrowDownLeft} title="No transfer mix yet" description="Incoming and outgoing transfers appear after syncing." />}
      </Card>
      <Card className="chart-panel flag-panel">
        <div className="panel-heading"><div><h2>Flag review</h2><p>Transactions by threshold status</p></div><Link className="subtle-link" to={demo ? '/demo/alerts' : '/alerts'}>Review alerts</Link></div>
        {loading ? <Skeleton className="chart-skeleton" /> : summary ? (
          <div className="flag-chart-wrap">
            <div className="flag-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={[{ name: 'Flagged', value: flagged }, { name: 'Not flagged', value: normal }]} dataKey="value" innerRadius="68%" outerRadius="88%" paddingAngle={4} stroke="none"><Cell fill="#fbbf24" /><Cell fill="#2b384d" /></Pie><Tooltip content={<CountTooltip />} /></PieChart>
              </ResponsiveContainer>
              <div className="flag-chart-center"><strong>{flagged}</strong><span>flagged</span></div>
            </div>
            <div className="flag-legend"><span><i className="legend-amber" /> Flagged <strong>{flagged}</strong></span><span><i className="legend-muted" /> Not flagged <strong>{normal}</strong></span></div>
          </div>
        ) : null}
        <p className="chart-footnote">A flag means an amount crossed a threshold; it is not proof of fraud.</p>
      </Card>
    </div>
  )
}
