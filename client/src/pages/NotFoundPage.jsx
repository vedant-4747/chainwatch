import { Link } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo'

export function NotFoundPage() {
  return <main className="not-found-page"><BrandLogo /><span className="not-found-code">404</span><h1>Page not found</h1><p>This page may have moved or the address may be incorrect.</p><Link className="button button-primary" to="/">Return to ChainWatch</Link></main>
}
