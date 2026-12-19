import { Activity, ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, EmptyState, Skeleton } from '../ui'
import { formatCompactDate, formatEth } from '../../utils/format'

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((item) => {
    const exactValue = item.payload.incomingEth ?? item.payload.outgoingEth ?? item.payload.amountEth ?? String(item.value)
    return <span key={item.dataKey}><i style={{ background: item.color }} />{item.name}: {formatEth(exactValue)} ETH</span>
  })}</div>
}

export default function DashboardCharts({ summary, loading, timeSeries, flagged, normal, demo }) {
  return (
    <div className="dashboard-grid">
      <Card className="chart-panel">
        <div className="panel-heading"><div><h2>Transaction activity</h2><p>Successful transfer amounts by day</p></div><span className="chart-period">Available history</span></div>
        {loading ? <Skeleton className="chart-skeleton" /> : timeSeries.length ? (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs><linearGradient id="incomingFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#22d3ee" stopOpacity=".24" /><stop offset="100%" stopColor="#22d3ee" stopOpacity="0" /></linearGradient></defs>
                <CartesianGrid stroke="#243044" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="date" tickFormatter={formatCompactDate} tick={{ fill: '#8290a5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8290a5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="incoming" name="Incoming" stroke="#22d3ee" fill="url(#incomingFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="outgoing" name="Outgoing" stroke="#34d399" fill="transparent" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyState icon={Activity} title="No activity to chart" description="Synchronize a wallet to populate transaction history." />}
        <div className="chart-legend"><span><i className="legend-cyan" /> Incoming</span><span><i className="legend-green" /> Outgoing</span></div>
      </Card>
      <Card className="chart-panel mix-panel">
        <div className="panel-heading"><div><h2>Transfer mix</h2><p>Incoming and outgoing ETH</p></div></div>
        {loading ? <Skeleton className="chart-skeleton" /> : (summary?.activity && (summary.activity.incoming.count + summary.activity.outgoing.count) > 0) ? (
          <>
            <div className="mix-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[
                  { direction: 'Incoming', amount: Number(summary.activity.incoming.totalEth || 0), amountEth: summary.activity.incoming.totalEth || '0' },
                  { direction: 'Outgoing', amount: Number(summary.activity.outgoing.totalEth || 0), amountEth: summary.activity.outgoing.totalEth || '0' },
                ]} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#243044" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="direction" tick={{ fill: '#9aa7b8', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#8290a5', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="amount" name="Amount" radius={[5, 5, 0, 0]}>{['#22d3ee', '#34d399'].map((color) => <Cell key={color} fill={color} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="activity-stats"><span><ArrowDownLeft size={15} /> In <strong>{summary.activity.incoming.count}</strong></span><span><ArrowUpRight size={15} /> Out <strong>{summary.activity.outgoing.count}</strong></span></div>
          </>
        ) : <EmptyState icon={ArrowDownLeft} title="No transfer mix yet" description="Incoming and outgoing transfers appear after syncing." />}
      </Card>
      <Card className="chart-panel flag-panel">
        <div className="panel-heading"><div><h2>Flag review</h2><p>Transactions by threshold status</p></div><Link className="subtle-link" to={demo ? '/demo/alerts' : '/alerts'}>Review alerts</Link></div>
        {loading ? <Skeleton className="chart-skeleton" /> : summary ? (
          <div className="flag-chart-wrap">
            <div className="flag-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={[{ name: 'Flagged', value: flagged }, { name: 'Not flagged', value: normal }]} dataKey="value" innerRadius="68%" outerRadius="88%" paddingAngle={4} stroke="none"><Cell fill="#fbbf24" /><Cell fill="#2b384d" /></Pie><Tooltip /></PieChart>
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
