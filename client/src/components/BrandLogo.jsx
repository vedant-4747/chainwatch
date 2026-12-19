import { Link } from 'react-router-dom'

export function BrandLogo({ to = '/', compact = false }) {
  return (
    <Link className="brand-lockup" to={to} aria-label="ChainWatch home">
      <svg aria-hidden="true" className="brand-mark" viewBox="0 0 40 40" fill="none">
        <path d="M20 3.5 34 11.6v16.8L20 36.5 6 28.4V11.6L20 3.5Z" stroke="currentColor" strokeWidth="1.6" />
        <path d="m20 10 8.3 4.8v10.4L20 30l-8.3-4.8V14.8L20 10Z" stroke="currentColor" strokeWidth="1.6" />
        <path d="M20 10v20m8.3-15.2L11.7 25.2m16.6 0L11.7 14.8" stroke="currentColor" strokeWidth="1.2" opacity=".8" />
        <circle cx="20" cy="20" r="2.4" fill="currentColor" />
      </svg>
      {!compact && <span>Chain<span className="brand-light">Watch</span></span>}
    </Link>
  )
}
