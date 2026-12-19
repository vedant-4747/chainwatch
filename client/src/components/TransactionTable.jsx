import { ArrowDownLeft, ArrowUpRight, ArrowLeftRight, ExternalLink, ShieldAlert } from 'lucide-react'
import { formatDate, formatEth, formatEthAboveThreshold, shortAddress } from '../utils/format'

const directionIcon = { incoming: ArrowDownLeft, outgoing: ArrowUpRight, internal: ArrowLeftRight }

export function TransactionTable({ transactions = [], onSelect, compact = false, thresholdEth }) {
  if (!transactions.length) {
    return <div className="table-empty">No transactions match these filters.</div>
  }
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Transaction</th>
            {!compact && <th>From / to</th>}
            <th>Direction</th>
            <th>Amount</th>
            <th>Status</th>
            {!compact && <th aria-label="Details" />}
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => {
            const DirectionIcon = directionIcon[transaction.direction] || ArrowLeftRight
            return (
              <tr key={transaction.id || transaction._id || transaction.hash} className={onSelect ? 'row-clickable' : ''} onClick={() => onSelect?.(transaction)}>
                <td>
                  <div className="transaction-hash">
                    {transaction.isFlagged && <ShieldAlert className="flag-icon" size={15} aria-label="Flagged" />}
                    <span title={transaction.hash} aria-label={`Transaction hash ${transaction.hash}`}>{shortAddress(transaction.hash)}</span>
                  </div>
                  <span className="cell-subtext">{formatDate(transaction.timestamp)}</span>
                </td>
                {!compact && (
                  <td>
                    <span className="address-line" title={transaction.fromAddress} aria-label={`From ${transaction.fromAddress}`}>From {shortAddress(transaction.fromAddress)}</span>
                    <span className="address-line" title={transaction.toAddress} aria-label={`To ${transaction.toAddress}`}>To&nbsp;&nbsp;&nbsp;&nbsp; {shortAddress(transaction.toAddress)}</span>
                  </td>
                )}
                <td><span className={`direction direction-${transaction.direction}`}><DirectionIcon size={14} />{transaction.direction || 'unknown'}</span></td>
                <td className="amount-cell">{formatEth(transaction.valueEth ?? '0')} <span>ETH</span>{transaction.isFlagged && thresholdEth != null && <small className="amount-excess">+{formatEthAboveThreshold(transaction.valueEth, thresholdEth)} ETH over</small>}</td>
                <td><span className={`status status-${transaction.status}`}>{transaction.status}</span></td>
                {!compact && <td><button className="table-open" aria-label="View transaction details" onClick={(event) => { event.stopPropagation(); onSelect?.(transaction) }}><ExternalLink size={15} /></button></td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
