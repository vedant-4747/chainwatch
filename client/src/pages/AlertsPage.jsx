import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../api/client'
import { TransactionDetails } from '../components/TransactionDetails'
import { TransactionTable } from '../components/TransactionTable'
import { Card, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { formatEth } from '../utils/format'

const DEMO_THRESHOLD_ETH = '10'

export function AlertsPage({ demo = false }) {
  const [threshold, setThreshold] = useState(demo ? DEMO_THRESHOLD_ETH : null)
  const [transactions, setTransactions] = useState([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const fetchAlerts = useCallback(async (signal) => {
    const transactionPath = demo ? '/demo/transactions?flagged=true&limit=100' : '/transactions?flagged=true&limit=100'
    const requests = [api.get(transactionPath, { signal })]
    if (!demo) requests.push(api.get('/settings', { signal }))
    const responses = await Promise.all(requests)
    return {
      transactions: responses[0].data.data.transactions || [],
      total: responses[0].data.data.pagination.total,
      thresholdEth: demo ? DEMO_THRESHOLD_ETH : responses[1].data.data.thresholdEth,
    }
  }, [demo])
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchAlerts(controller.signal)
      .then(({ transactions: nextTransactions, total: nextTotal, thresholdEth }) => {
        if (!active) return
        setTransactions(nextTransactions)
        setTotal(nextTotal)
        setThreshold(thresholdEth)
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
  }, [fetchAlerts])
  const refresh = () => {
    setLoading(true)
    setError('')
    fetchAlerts()
      .then(({ transactions: nextTransactions, total: nextTotal, thresholdEth }) => {
        setTransactions(nextTransactions)
        setTotal(nextTotal)
        setThreshold(thresholdEth)
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow="THRESHOLD REVIEW" title="Alerts" description="Review successful transactions that exceeded the configured transfer threshold." actions={!demo && <Link className="button button-secondary" to="/settings">Manage threshold</Link>} />
      {demo && <div className="demo-notice"><span className="notice-dot" /><div><strong>Demo alerts</strong><span>These examples use the demo dataset’s sample 10 ETH threshold.</span></div></div>}
      <div className="alert-explainer"><Info size={17} /><p>A flagged transaction indicates that its successful transfer amount crossed your threshold. <strong>It is not proof of fraudulent activity.</strong></p><span>Current threshold <strong>{threshold == null ? '—' : `${formatEth(threshold)} ETH`}</strong></span></div>
      {error && <div className="inline-error" role="alert"><span>{error}</span><button className="text-button" onClick={refresh}>Retry</button></div>}
      <Card className="transactions-panel">
        <div className="panel-heading"><div><h2>Flagged transactions</h2><p>{loading ? 'Loading alerts…' : `${total} ${total === 1 ? 'transaction' : 'transactions'} above threshold`}</p></div><span className="flag-summary-icon"><ShieldAlert size={18} /></span></div>
        {loading ? <div className="skeleton-list transaction-skeleton"><Skeleton /><Skeleton /><Skeleton /></div> : transactions.length ? <TransactionTable transactions={transactions} onSelect={setSelected} /> : <EmptyState icon={AlertTriangle} title="No flagged transactions" description="There are no successful transfers above this threshold in the available history." action={!demo && <Link className="button button-secondary" to="/wallets">Manage wallets</Link>} />}
      </Card>
      {total > 100 && <p className="page-footnote">Showing the latest 100 flagged transactions. Use the transaction explorer for additional filtering.</p>}
      <TransactionDetails transaction={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
