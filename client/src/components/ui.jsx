import { useEffect } from 'react'
import { AlertCircle, LoaderCircle, X } from 'lucide-react'

export function Button({ children, variant = 'primary', className = '', loading = false, disabled = false, ...props }) {
  return (
    <button
      className={`button button-${variant} ${className}`}
      {...props}
      disabled={loading || disabled}
    >
      {loading && <LoaderCircle aria-hidden="true" size={16} className="spin" />}
      {children}
    </button>
  )
}

export function Card({ children, className = '' }) {
  return <section className={`panel ${className}`}>{children}</section>
}

export function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  )
}

export function EmptyState({ icon: Icon = AlertCircle, title, description, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon size={20} /></span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className="page-loader" role="status">
      <LoaderCircle className="spin" size={24} />
      <span>{label}</span>
    </div>
  )
}

export function Dialog({ open, onClose, title, children, size = 'normal' }) {
  useEffect(() => {
    if (!open) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`dialog dialog-${size}`} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
        <header className="dialog-header">
          <h2 id="dialog-title">{title}</h2>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </header>
        {children}
      </section>
    </div>
  )
}
