import { Copy, ExternalLink, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { formatDate, formatEth } from '../utils/format'
import { Button } from './ui'

function CopyField({ label, value }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value || '')
      toast.success(`${label} copied`)
    } catch {
      toast.error('Clipboard access is unavailable')
    }
  }
  return (
    <div className="detail-field">
      <span>{label}</span>
      <div><code>{value || '—'}</code><button className="icon-button" onClick={copy} aria-label={`Copy ${label}`}><Copy size={15} /></button></div>
    </div>
  )
}

export function TransactionDetails({ transaction, onClose }) {
  if (!transaction) return null
  const explorerUrl = `https://etherscan.io/tx/${transaction.hash}`
  return (
    <div className="drawer-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="details-drawer" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title">
        <header className="dialog-header">
          <div><p className="eyebrow">Transaction details</p><h2 id="transaction-detail-title">Ethereum transfer</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close details"><X size={18} /></button>
        </header>
        <div className="detail-amount">{formatEth(transaction.valueEth ?? '0')} <span>ETH</span></div>
        <span className={`status status-${transaction.status}`}>{transaction.status}</span>
        <div className="detail-list">
          <CopyField label="Transaction hash" value={transaction.hash} />
          <CopyField label="From address" value={transaction.fromAddress} />
          <CopyField label="To address" value={transaction.toAddress} />
          <div className="detail-field"><span>Date and time</span><strong>{formatDate(transaction.timestamp)}</strong></div>
          <div className="detail-field"><span>Direction</span><strong>{transaction.direction || 'unknown'}</strong></div>
          <div className="detail-field"><span>Flag status</span><strong>{transaction.isFlagged ? 'Above threshold' : 'Not flagged'}</strong></div>
          {transaction.blockNumber != null && <div className="detail-field"><span>Block</span><strong>{transaction.blockNumber}</strong></div>}
        </div>
        {transaction.synthetic
          ? <p className="synthetic-explorer-note">Explorer links are unavailable for synthetic demo records.</p>
          : <a className="button button-secondary explorer-link" href={explorerUrl} target="_blank" rel="noreferrer">
            View on Etherscan <ExternalLink size={15} />
          </a>}
        <Button variant="ghost" className="drawer-close" onClick={onClose}>Close</Button>
      </aside>
    </div>
  )
}
