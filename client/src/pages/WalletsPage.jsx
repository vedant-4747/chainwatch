import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Pencil, Plus, RefreshCw, Trash2, WalletCards } from 'lucide-react'
import toast from 'react-hot-toast'
import api, { getErrorMessage, mutate } from '../api/client'
import { Button, Card, Dialog, EmptyState, PageHeader } from '../components/ui'
import { formatDate, shortAddress, isEthereumAddress } from '../utils/format'

export function WalletsPage({ demo = false }) {
  const [wallets, setWallets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null)
  const [address, setAddress] = useState('')
  const [label, setLabel] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState('')
  const [copied, setCopied] = useState('')

  const fetchWallets = useCallback(async (signal) => {
    if (demo) {
      const { data } = await api.get('/demo/dashboard', { signal })
      return data.data.wallets || []
    }
    const { data } = await api.get('/wallets', { signal })
    return data.data.wallets
  }, [demo])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchWallets(controller.signal)
      .then((result) => {
        if (!active) return
        setWallets(result)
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
  }, [fetchWallets])

  const refresh = () => {
    setLoading(true)
    setError('')
    fetchWallets()
      .then((result) => {
        setWallets(result)
        setError('')
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false))
  }

  const openAdd = () => {
    setAddress('')
    setLabel('')
    setFormError('')
    setDialog({ type: 'add' })
  }
  const openEdit = (wallet) => {
    setLabel(wallet.label || '')
    setFormError('')
    setDialog({ type: 'edit', wallet })
  }

  const saveWallet = async (event) => {
    event.preventDefault()
    setFormError('')
    if (dialog.type === 'add' && !isEthereumAddress(address)) {
      setFormError('Enter a valid 42-character Ethereum address.')
      return
    }
    if (!label.trim() && dialog.type === 'edit') {
      setFormError('Label cannot be empty.')
      return
    }
    setSaving(true)
    try {
      if (dialog.type === 'add') {
        const { data } = await mutate('post', '/wallets', { address: address.trim(), label: label.trim() })
        setWallets((items) => [data.data.wallet, ...items])
        toast.success('Wallet added')
      } else {
        const id = dialog.wallet._id
        const { data } = await mutate('patch', `/wallets/${id}`, { label: label.trim() })
        setWallets((items) => items.map((item) => item._id === id ? data.data.wallet : item))
        toast.success('Wallet label updated')
      }
      setDialog(null)
    } catch (requestError) {
      const code = requestError.response?.data?.error?.code
      setFormError(code === 'DUPLICATE_RESOURCE' ? 'This address is already being monitored.' : getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const removeWallet = async () => {
    setSaving(true)
    try {
      await mutate('delete', `/wallets/${dialog.wallet._id}`)
      setWallets((items) => items.filter((item) => item._id !== dialog.wallet._id))
      toast.success('Wallet removed')
      setDialog(null)
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const syncWallet = async (wallet) => {
    setSyncing(wallet._id)
    try {
      const { data } = await mutate('post', `/wallets/${wallet._id}/sync`)
      setWallets((items) => items.map((item) => item._id === wallet._id ? { ...item, lastSyncedAt: data.data.lastSyncedAt } : item))
      toast.success(`Synchronization complete · ${data.data.fetchedCount} transactions fetched`)
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setSyncing('')
    }
  }

  const copyAddress = async (value) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      window.setTimeout(() => setCopied(''), 1500)
      toast.success('Address copied')
    } catch {
      toast.error('Clipboard access is unavailable')
    }
  }

  return (
    <div className="page-content">
      <PageHeader eyebrow={demo ? undefined : 'ADDRESS BOOK'} title="Wallets" description={demo ? undefined : 'Manage Ethereum addresses and synchronize transaction history on demand.'}
        actions={!demo && <><Button variant="secondary" onClick={refresh} disabled={loading}><RefreshCw size={16} className={loading ? 'spin' : ''} /> Refresh</Button><Button onClick={openAdd}><Plus size={16} /> Add wallet</Button></>} />
      {demo && <div className="demo-notice"><span className="notice-dot" /><strong>Read-only</strong><span>Synthetic addresses · wallet changes disabled</span></div>}
      {error && <div className="inline-error" role="alert"><span>{error}</span><button className="text-button" onClick={refresh}>Retry</button></div>}
      <Card className="wallet-list-panel">
        <div className="panel-heading"><div><h2>Monitored addresses</h2><p>{loading ? 'Loading wallets…' : `${wallets.length} ${wallets.length === 1 ? 'wallet' : 'wallets'}`}</p></div></div>
        {loading ? <div className="wallet-loading"><div /><div /><div /></div> : wallets.length ? (
          <div className="wallet-list">
            {wallets.map((wallet) => <article className="wallet-row" key={wallet._id || wallet.id}>
              <span className="wallet-token"><WalletCards size={18} /></span>
              <div className="wallet-main-info"><strong>{wallet.label || 'Unlabelled wallet'}</strong><span title={wallet.address}>{wallet.address}</span></div>
              <div className="wallet-sync-info"><span>Last synchronized</span><strong>{demo ? 'Not applicable · demo address' : formatDate(wallet.lastSyncedAt)}</strong>{wallet.transactionCount != null && <small className="wallet-activity-stat" aria-label={`${wallet.transactionCount} transactions involving this wallet, ${wallet.flaggedTransactionCount || 0} flagged`}>{wallet.transactionCount} transactions · {wallet.flaggedTransactionCount || 0} flagged</small>}</div>
              <button className="icon-button" onClick={() => copyAddress(wallet.address)} aria-label="Copy full wallet address" title="Copy address">{copied === wallet.address ? <Check size={17} /> : <Copy size={17} />}</button>
              {!demo && <div className="wallet-actions">
                <Button variant="secondary" onClick={() => syncWallet(wallet)} loading={syncing === wallet._id} disabled={Boolean(syncing && syncing !== wallet._id)}><RefreshCw size={15} /> Sync</Button>
                <button className="icon-button" onClick={() => openEdit(wallet)} aria-label="Edit wallet label" title="Edit label"><Pencil size={16} /></button>
                <button className="icon-button danger-icon" onClick={() => setDialog({ type: 'delete', wallet })} aria-label="Delete wallet" title="Delete wallet"><Trash2 size={16} /></button>
              </div>}
            </article>)}
          </div>
        ) : <EmptyState icon={WalletCards} title={demo ? 'No demo wallets available' : 'No wallets monitored yet'} description={demo ? 'The demo API returned an empty wallet list.' : 'Add an Ethereum address to begin collecting its transaction history.'} action={!demo && <Button onClick={openAdd}><Plus size={16} /> Add your first wallet</Button>} />}
      </Card>
      {!demo && <p className="page-footnote">Synchronization fetches normal transactions from Etherscan. It is not automatic or real-time.</p>}

      <Dialog open={dialog?.type === 'add' || dialog?.type === 'edit'} onClose={() => setDialog(null)} title={dialog?.type === 'add' ? 'Add monitored wallet' : 'Edit wallet label'}>
        <form className="dialog-form" onSubmit={saveWallet}>
          {dialog?.type === 'add' && <><label className="field-label" htmlFor="wallet-address">Ethereum address</label><input id="wallet-address" className="text-input" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="0x…" autoComplete="off" maxLength={42} /></>}
          <label className="field-label" htmlFor="wallet-label">Wallet label <span className="optional-label">optional</span></label>
          <input id="wallet-label" className="text-input" value={label} onChange={(event) => setLabel(event.target.value)} maxLength={80} placeholder="e.g. Treasury" />
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="dialog-actions"><Button type="button" variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button type="submit" loading={saving}>{dialog?.type === 'add' ? 'Add wallet' : 'Save label'}</Button></div>
        </form>
      </Dialog>
      <Dialog open={dialog?.type === 'delete'} onClose={() => setDialog(null)} title="Remove this wallet?">
        <div className="dialog-form"><p className="dialog-copy">This removes <strong>{dialog?.wallet.label || shortAddress(dialog?.wallet.address || '')}</strong> from monitoring and may remove transactions that are no longer associated with any monitored wallet. This cannot be undone.</p><div className="dialog-actions"><Button variant="secondary" onClick={() => setDialog(null)}>Cancel</Button><Button variant="danger" loading={saving} onClick={removeWallet}>Remove wallet</Button></div></div>
      </Dialog>
    </div>
  )
}
