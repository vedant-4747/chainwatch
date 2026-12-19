import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { Activity, ArrowUpRight, BellRing, RefreshCw, WalletCards } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { getErrorMessage, mutate } from '../api/client'
import { Card, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { TransactionTable } from '../components/TransactionTable'
import { formatDate, formatEth, shortAddress } from '../utils/format'

const DashboardCharts = lazy(() => import('../components/dashboard/DashboardCharts'))

function MetricCard({ title, value, note, icon: Icon, tone }) {
  return <Card className="metric-card"><div className={`metric-icon metric-${tone}`}><Icon size={18} /></div><p>{title}</p><strong>{value}</strong><span>{note}</span></Card>
}

export function DashboardPage({ demo = false }) {
  const [summary, setSummary] = useState(null)
  const [wallets, setWallets] = useState([])
  const [flaggedTransactions, setFlaggedTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [syncingWalletId, setSyncingWalletId] = useState('')

  const fetchDashboard = useCallback(async (signal) => {
    if (demo) {
        const [dashboardResponse, flaggedResponse] = await Promise.all([
          api.get('/demo/dashboard', { signal }),
          api.get('/demo/transactions?flagged=true&limit=5', { signal }),
        ])
        return {
          summary: dashboardResponse.data.data,
          wallets: dashboardResponse.data.data.wallets || [],
          flaggedTransactions: flaggedResponse.data.data.transactions || [],
        }
    }

    const [summaryResponse, walletsResponse, flaggedResponse] = await Promise.all([
      api.get('/dashboard/summary', { signal }),
      api.get('/wallets', { signal }),
      api.get('/transactions?flagged=true&limit=5', { signal }),
    ])
    return {
      summary: summaryResponse.data.data,
      wallets: walletsResponse.data.data.wallets,
      flaggedTransactions: flaggedResponse.data.data.transactions,
    }
  }, [demo])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchDashboard(controller.signal)
      .then(({ summary: nextSummary, wallets: nextWallets, flaggedTransactions: nextFlagged }) => {
        if (!active) return
        setSummary(nextSummary)
        setWallets(nextWallets)
        setFlaggedTransactions(nextFlagged)
        setError('')
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [fetchDashboard])

  const refresh = () => {
    setLoading(true)
    setError('')
    fetchDashboard()
      .then(({ summary: nextSummary, wallets: nextWallets, flaggedTransactions: nextFlagged }) => {
        setSummary(nextSummary)
        setWallets(nextWallets)
        setFlaggedTransactions(nextFlagged)
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }

  const timeSeries = useMemo(() => (summary?.timeSeries || []).map((item) => ({
    ...item,
    incoming: Number(item.incomingEth || 0),
    outgoing: Number(item.outgoingEth || 0),
    internal: Number(item.internalEth || 0),
  })), [summary])
  const flagged = summary?.flaggedTransactionCount || 0
  const normal = Math.max(0, (summary?.transactionCount || 0) - flagged)
  const lastSyncedAt = wallets.reduce((latest, wallet) => {
    if (!wallet.lastSyncedAt) return latest
    return !latest || new Date(wallet.lastSyncedAt) > new Date(latest) ? wallet.lastSyncedAt : latest
  }, null)
  const recent = summary?.recentTransactions || []
  const syncWallet = async (wallet) => {
    setSyncingWalletId(wallet._id)
    try {
      const { data } = await mutate('post', `/wallets/${wallet._id}/sync`)
      setWallets((items) => items.map((item) => item._id === wallet._id ? { ...item, lastSyncedAt: data.data.lastSyncedAt } : item))
      toast.success(`Synchronization complete · ${data.data.fetchedCount} transactions fetched`)
      const { summary: nextSummary, wallets: nextWallets, flaggedTransactions: nextFlagged } = await fetchDashboard()
      setSummary(nextSummary)
      setWallets(nextWallets)
      setFlaggedTransactions(nextFlagged)
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setSyncingWalletId('')
    }
  }

  return (
    <div className="page-content">
      <PageHeader
        eyebrow={demo ? 'SYNTHETIC WORKSPACE' : 'YOUR WORKSPACE'}
        title="Overview"
        description={demo ? 'Explore sample wallet activity. This data is synthetic and separate from user accounts.' : 'A clear view of your monitored Ethereum wallet activity.'}
        actions={<>
          {!demo && <Link className="button button-secondary" to="/wallets"><WalletCards size={16} /> Add wallet</Link>}
          {!demo && <button className="button button-primary" onClick={refresh} disabled={loading}><RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh</button>}
        </>}
      />
      {demo && <div className="demo-notice"><span className="notice-dot" /><div><strong>Demo mode</strong><span>Read-only synthetic data. Changes and wallet synchronization are disabled.</span></div></div>}
      {error && <div className="inline-error" role="alert"><span>{error}</span><button className="text-button" onClick={refresh}>Retry</button></div>}

      <div className="metric-grid">
        <MetricCard title="Monitored wallets" value={loading ? '—' : summary?.walletCount ?? 0} note="Ethereum addresses" icon={WalletCards} tone="cyan" />
        <MetricCard title="Transactions" value={loading ? '—' : summary?.transactionCount ?? 0} note="Across monitored wallets" icon={Activity} tone="blue" />
        <MetricCard title="Transferred ETH" value={loading ? '—' : `${formatEth(summary?.totalSuccessfulEth || '0')} ETH`} note="Successful transfers" icon={ArrowUpRight} tone="green" />
        <MetricCard title="Flagged transactions" value={loading ? '—' : flagged} note="Above configured threshold" icon={BellRing} tone="amber" />
      </div>

      <Suspense fallback={<div className="dashboard-grid"><Skeleton className="chart-skeleton" /><Skeleton className="chart-skeleton" /></div>}>
        <DashboardCharts summary={summary} loading={loading} timeSeries={timeSeries} flagged={flagged} normal={normal} demo={demo} />
      </Suspense>

      <div className="dashboard-bottom-grid">
        <Card className="recent-panel">
          <div className="panel-heading"><div><h2>Recent transactions</h2><p>Latest activity across your wallets</p></div><Link className="subtle-link" to={demo ? '/demo/transactions' : '/transactions'}>View all <ArrowUpRight size={14} /></Link></div>
          {loading ? <div className="skeleton-list"><Skeleton /><Skeleton /><Skeleton /></div> : <TransactionTable transactions={recent.slice(0, 5)} compact />}
        </Card>
        <Card className="flagged-recent-panel">
          <div className="panel-heading"><div><h2>Recent flagged transactions</h2><p>Successful transfers above the threshold</p></div><Link className="subtle-link" to={demo ? '/demo/alerts' : '/alerts'}>View alerts <ArrowUpRight size={14} /></Link></div>
          {loading ? <div className="skeleton-list"><Skeleton /><Skeleton /></div> : flaggedTransactions.length ? <TransactionTable transactions={flaggedTransactions.slice(0, 5)} compact /> : <EmptyState icon={BellRing} title="Nothing flagged" description="No above-threshold transfers are available." />}
        </Card>
        <Card className="wallet-overview">
          <div className="panel-heading"><div><h2>Monitored wallets</h2><p>{wallets.length} {wallets.length === 1 ? 'address' : 'addresses'}</p></div><Link className="subtle-link" to={demo ? '/demo/wallets' : '/wallets'}>View wallets <ArrowUpRight size={14} /></Link></div>
          {loading ? <div className="skeleton-list"><Skeleton /><Skeleton /></div> : wallets.length ? (
            <div className="wallet-mini-list">{wallets.slice(0, 4).map((wallet) => <div className="wallet-mini" key={wallet.id || wallet._id}><span className="wallet-token"><WalletCards size={16} /></span><div><strong>{wallet.label || 'Unlabelled wallet'}</strong><span>{shortAddress(wallet.address)}</span></div>{!demo && <button className="wallet-mini-sync" disabled={Boolean(syncingWalletId)} onClick={() => syncWallet(wallet)} aria-label={`Synchronize ${wallet.label || 'wallet'}`} title="Synchronize wallet"><RefreshCw size={14} className={syncingWalletId === wallet._id ? 'spin' : ''} /></button>}<span className="wallet-sync-dot" title={demo ? 'Synthetic demo address' : wallet.lastSyncedAt ? `Synced ${formatDate(wallet.lastSyncedAt)}` : 'Not synchronized'} /></div>)}</div>
          ) : <EmptyState icon={WalletCards} title="No monitored wallets" description={demo ? 'Demo wallets will appear here.' : 'Add an address to start monitoring.'} />}
          <div className="sync-summary"><span>Last synchronization</span><strong>{demo ? 'Not applicable · synthetic data' : lastSyncedAt ? formatDate(lastSyncedAt) : 'Not synchronized yet'}</strong></div>
        </Card>
      </div>
    </div>
  )
}
