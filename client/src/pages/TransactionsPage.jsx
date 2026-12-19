import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Search, ShieldAlert } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import { TransactionTable } from '../components/TransactionTable'
import { TransactionDetails } from '../components/TransactionDetails'
import { Button, Card, EmptyState, PageHeader, Skeleton } from '../components/ui'
import { formatEth } from '../utils/format'

const emptyFilters = { search: '', walletId: '', direction: '', status: '', flagged: '', from: '', to: '' }
const filterLabels = {
  search: 'Search',
  walletId: 'Wallet',
  direction: 'Direction',
  status: 'Status',
  flagged: 'Flag',
  from: 'From',
  to: 'To',
}

export function TransactionsPage({ demo = false }) {
  const [filters, setFilters] = useState(emptyFilters)
  const [applied, setApplied] = useState(emptyFilters)
  const [wallets, setWallets] = useState([])
  const [transactions, setTransactions] = useState([])
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0, limit: 25 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [walletError, setWalletError] = useState('')
  const [selected, setSelected] = useState(null)
  const activeFilters = Object.entries(applied)
    .filter(([, value]) => Boolean(value))
    .map(([key, value]) => {
      if (key === 'walletId') {
        return `${filterLabels[key]}: ${wallets.find((wallet) => (wallet._id || wallet.id) === value)?.label || 'selected wallet'}`
      }
      if (key === 'flagged') return `${filterLabels[key]}: ${value === 'true' ? 'Flagged' : 'Not flagged'}`
      if (key === 'direction' || key === 'status') {
        return `${filterLabels[key]}: ${value[0].toUpperCase()}${value.slice(1)}`
      }
      return `${filterLabels[key]}: ${value}`
    })
  const hasFilters = activeFilters.length > 0

  const fetchWallets = useCallback(async (signal) => {
    if (demo) {
      const { data } = await api.get('/demo/dashboard', { signal })
      return data.data.wallets || []
    }
    const { data } = await api.get('/wallets', { signal })
    return data.data.wallets
  }, [demo])

  const fetchTransactions = useCallback(async (signal) => {
    const params = new URLSearchParams({ page: String(page), limit: '25' })
    Object.entries(applied).forEach(([key, value]) => {
      if (!value) return
      if (key === 'to') {
        params.set(key, new Date(`${value}T23:59:59.999Z`).toISOString())
      } else if (key === 'from') {
        params.set(key, new Date(`${value}T00:00:00.000Z`).toISOString())
      } else {
        params.set(key, value)
      }
    })
    const { data } = await api.get(`${demo ? '/demo/transactions' : '/transactions'}?${params.toString()}`, { signal })
    return {
      transactions: data.data.transactions || [],
      pagination: data.data.pagination,
    }
  }, [applied, demo, page])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchWallets(controller.signal)
      .then((result) => {
        if (!active) return
        setWallets(result)
        setWalletError('')
      })
      .catch((requestError) => {
        if (active) setWalletError(getErrorMessage(requestError))
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [fetchWallets])
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchTransactions(controller.signal)
      .then(({ transactions: results, pagination: pageData }) => {
        if (!active) return
        setTransactions(results)
        setPagination(pageData)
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
  }, [fetchTransactions])

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const refreshTransactions = () => {
    setLoading(true)
    setError('')
    fetchTransactions()
      .then(({ transactions: results, pagination: pageData }) => {
        setTransactions(results)
        setPagination(pageData)
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }
  const refreshWallets = () => {
    setWalletError('')
    fetchWallets()
      .then(setWallets)
      .catch((requestError) => setWalletError(getErrorMessage(requestError)))
  }
  const applyFilters = (event) => {
    event.preventDefault()
    if (filters.from && filters.to && filters.from > filters.to) {
      setError('The start date must be on or before the end date.')
      return
    }
    setError('')
    setLoading(true)
    setPage(1)
    setApplied({ ...filters })
  }
  const resetFilters = () => {
    setFilters(emptyFilters)
    setApplied(emptyFilters)
    setLoading(true)
    setError('')
    setPage(1)
  }
  const changePage = (nextPage) => {
    setLoading(true)
    setError('')
    setPage(nextPage)
  }

  const range = useMemo(() => {
    if (!pagination.total) return 'No results'
    const start = (pagination.page - 1) * pagination.limit + 1
    return `${start}–${Math.min(start + transactions.length - 1, pagination.total)} of ${pagination.total}`
  }, [pagination, transactions.length])

  return (
    <div className="page-content">
      <PageHeader eyebrow={demo ? undefined : 'ACTIVITY LOG'} title="Transactions" description={demo ? undefined : 'Search and filter the transaction history returned by your monitored wallets.'} />
      {demo && <div className="demo-notice"><span className="notice-dot" /><strong>Read-only</strong><span>Synthetic records · no account data</span></div>}
      {(error || walletError) && <div className="inline-error" role="alert"><span>{error || walletError}</span><button className="text-button" onClick={error ? refreshTransactions : refreshWallets}>Retry</button></div>}
      <Card className="filter-panel">
        <form className="filter-form" onSubmit={applyFilters}>
          <label className="filter-search"><span className="sr-only">Search transactions</span><Search size={16} /><input value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Search hash or address" maxLength={100} /></label>
          <label><span className="sr-only">Wallet</span><select value={filters.walletId} onChange={(event) => updateFilter('walletId', event.target.value)}><option value="">All wallets</option>{wallets.map((wallet) => <option key={wallet._id || wallet.id} value={wallet._id || wallet.id}>{wallet.label || wallet.address.slice(0, 10)}</option>)}</select></label>
          <label><span className="sr-only">Direction</span><select value={filters.direction} onChange={(event) => updateFilter('direction', event.target.value)}><option value="">All directions</option><option value="incoming">Incoming</option><option value="outgoing">Outgoing</option><option value="internal">Internal</option>{!demo && <option value="none">None</option>}</select></label>
          <label><span className="sr-only">Status</span><select value={filters.status} onChange={(event) => updateFilter('status', event.target.value)}><option value="">All statuses</option><option value="success">Success</option><option value="failed">Failed</option><option value="pending">Pending</option></select></label>
          <label><span className="sr-only">Flag status</span><select value={filters.flagged} onChange={(event) => updateFilter('flagged', event.target.value)}><option value="">All flags</option><option value="true">Flagged</option><option value="false">Not flagged</option></select></label>
          <div className="date-filter-group">
            <label className="date-filter"><span>From</span><input type="date" value={filters.from} onChange={(event) => updateFilter('from', event.target.value)} /></label>
            <label className="date-filter"><span>To</span><input type="date" value={filters.to} onChange={(event) => updateFilter('to', event.target.value)} /></label>
          </div>
          <div className="filter-actions"><Button type="submit"><Search size={15} /> Apply</Button><Button type="button" variant="ghost" onClick={resetFilters}><RotateCcw size={15} /> Reset</Button></div>
        </form>
      </Card>
      <Card className="transactions-panel">
        <div className="panel-heading"><div><h2>Transaction history</h2><p>{loading ? 'Loading records…' : range}</p></div>{hasFilters && <span className="filter-active-label" aria-label={`${activeFilters.length} active filters`}>Filters applied · {activeFilters.length}</span>}</div>
        {hasFilters && <div className="active-filter-list" aria-label="Active filters">{activeFilters.map((filter) => <span className="active-filter-chip" key={filter}>{filter}</span>)}</div>}
        {loading ? <div className="skeleton-list transaction-skeleton"><Skeleton /><Skeleton /><Skeleton /><Skeleton /></div> : transactions.length ? (
          <>
            <div className="mobile-transactions">{transactions.map((transaction) => (
              <button key={transaction.id || transaction._id || transaction.hash} className="mobile-transaction" onClick={() => setSelected(transaction)}>
                <span className={`mobile-direction ${transaction.direction}`}>{transaction.direction}{transaction.isFlagged && <i className="mobile-flag-badge"><ShieldAlert size={11} /> Flagged</i>}</span><strong>{formatEth(transaction.valueEth || '0')} ETH</strong><span className="mobile-tx-meta">{transaction.status} · {new Date(transaction.timestamp).toLocaleString()}</span><span className="mobile-tx-hash" title={transaction.hash} aria-label={`Transaction hash ${transaction.hash}`}>{transaction.hash}</span>
              </button>
            ))}</div>
            <div className="desktop-transactions"><TransactionTable transactions={transactions} onSelect={setSelected} /></div>
            <div className="pagination">
              <span>{range}</span>
              <div><Button variant="secondary" disabled={page <= 1 || loading} onClick={() => changePage(Math.max(1, page - 1))}><ChevronLeft size={16} /> Previous</Button><span>Page {pagination.page} of {Math.max(pagination.totalPages, 1)}</span><Button variant="secondary" disabled={page >= pagination.totalPages || loading} onClick={() => changePage(page + 1)}>Next <ChevronRight size={16} /></Button></div>
            </div>
          </>
        ) : <EmptyState icon={Search} title="No transactions found" description={hasFilters ? 'Try adjusting or resetting your filters.' : 'There are no transaction records yet.'} action={hasFilters && <Button variant="secondary" onClick={resetFilters}><RotateCcw size={15} /> Reset filters</Button>} />}
      </Card>
      <TransactionDetails transaction={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
