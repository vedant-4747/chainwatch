import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Eye, GitBranch, ShieldCheck, Wallet, Waypoints } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandLogo } from '../components/BrandLogo'
import { Button } from '../components/ui'
import api, { getErrorMessage } from '../api/client'
import { formatEth, shortAddress } from '../utils/format'

const currentYear = new Date().getFullYear()

export function LandingPage() {
  const [preview, setPreview] = useState(null)
  const [previewError, setPreviewError] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const fetchPreview = useCallback(async (signal) => {
    const { data } = await api.get('/demo/dashboard', { signal })
    return data.data
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    fetchPreview(controller.signal)
      .then((data) => {
        if (active) setPreview(data)
      })
      .catch((error) => {
        if (active) setPreviewError(getErrorMessage(error))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [fetchPreview])
  const retryPreview = () => {
    setLoading(true)
    setPreviewError('')
    fetchPreview()
      .then(setPreview)
      .catch((error) => setPreviewError(getErrorMessage(error)))
      .finally(() => setLoading(false))
  }

  return (
    <div className="landing-page">
      <header className="landing-nav">
        <BrandLogo />
        <nav className="landing-links" aria-label="Main">
          <a href="#features">Features</a><a href="#how-it-works">How it works</a>
        </nav>
        <div className="landing-auth">
          <Link className="text-link" to="/login">Log in</Link>
          <Button onClick={() => navigate('/register')}>Get started <ArrowRight size={16} /></Button>
        </div>
      </header>
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="kicker-line" /> ETHEREUM WALLET OVERSIGHT</div>
            <h1>Know what moves.<br /><span>See what stands out.</span></h1>
            <p>Monitor Ethereum wallet activity in one clear workspace. Track transfers, review flagged amounts and keep your attention on the transactions that matter.</p>
            <div className="hero-actions">
              <Button onClick={() => navigate('/demo')}>Explore demo <ArrowUpRight size={16} /></Button>
              <Link className="secondary-hero-link" to="/register">Create an account <ArrowRight size={15} /></Link>
            </div>
            <div className="hero-note"><ShieldCheck size={16} /> Private by design · Session-based authentication</div>
          </div>
          <div className="preview-wrap">
            <div className="preview-label"><span className="demo-indicator"><span /> DEMO DATA</span><span>Dashboard preview</span></div>
            <div className="preview-window">
              <div className="preview-topline"><span className="preview-brand-dot" /> CHAINWATCH <span className="preview-window-title">Overview</span><span className="preview-connection"><span /> Demo</span></div>
              {loading ? <div className="preview-loading"><span /><span /><span /></div> : preview ? (
                <>
                  <div className="preview-metrics">
                    <div><span>Monitored wallets</span><strong>{preview.walletCount}</strong><small>Demo wallets</small></div>
                    <div><span>Transactions</span><strong>{preview.transactionCount}</strong><small>Sample history</small></div>
                    <div><span>Transferred ETH</span><strong>{formatEth(preview.totalSuccessfulEth)} <i>ETH</i></strong><small>Successful transfers</small></div>
                    <div><span>Flagged</span><strong className="preview-flag">{preview.flaggedTransactionCount}</strong><small>Above sample threshold</small></div>
                  </div>
                  <div className="preview-chart">
                    <div><strong>Activity overview</strong><span>Incoming and outgoing</span></div>
                    <div className="mini-chart" aria-label="Demo transaction activity chart">
                      {(preview.timeSeries || []).slice(-7).map((day, index) => {
                        const incoming = Math.max(12, Math.min(92, Number(day.incomingEth || 0) * 5 + 15))
                        const outgoing = Math.max(8, Math.min(70, Number(day.outgoingEth || 0) * 7 + 10))
                        return <div className="mini-chart-day" key={`${day.date}-${index}`}><i style={{ height: `${incoming}%` }} /><i style={{ height: `${outgoing}%` }} /></div>
                      })}
                    </div>
                    <div className="preview-legend"><span><i className="legend-cyan" /> Incoming</span><span><i className="legend-green" /> Outgoing</span></div>
                  </div>
                  <div className="preview-recent"><div className="preview-recent-heading"><strong>Recent transactions</strong><span>Sample</span></div>
                    {(preview.recentTransactions || []).slice(0, 2).map((transaction) => <div className="preview-tx" key={transaction.id}><span className={transaction.isFlagged ? 'preview-tx-flag' : ''}>{shortAddress(transaction.hash)}</span><span>{formatEth(transaction.valueEth)} ETH</span><span>{transaction.isFlagged ? 'Flagged' : transaction.direction}</span></div>)}
                  </div>
                </>
              ) : (
                <div className="preview-unavailable"><p>Demo preview is temporarily unavailable.</p><span>{previewError}</span><button onClick={retryPreview}>Retry</button></div>
              )}
            </div>
            <p className="preview-caption">A preview populated from ChainWatch’s read-only synthetic demo API.</p>
          </div>
        </section>

        <section className="feature-section" id="features">
          <div className="section-heading"><span className="eyebrow">BUILT FOR CLARITY</span><h2>One view of your watched wallets.</h2><p>Useful visibility without overstating what the data can tell you.</p></div>
          <div className="feature-grid">
            <article className="feature-card"><span><Wallet size={19} /></span><h3>Wallet activity</h3><p>Keep an organized list of addresses and synchronize transaction history on demand.</p></article>
            <article className="feature-card"><span><ShieldCheck size={19} /></span><h3>Threshold alerts</h3><p>Surface successful transfers that exceed your configured ETH threshold for review.</p></article>
            <article className="feature-card"><span><Eye size={19} /></span><h3>Transaction explorer</h3><p>Search and filter transfers by wallet, direction, status, date range and flag state.</p></article>
          </div>
        </section>
        <section className="how-section" id="how-it-works">
          <div><span className="eyebrow">HOW IT WORKS</span><h2>Simple, deliberate monitoring.</h2><p>ChainWatch organizes wallet data fetched from Etherscan. It does not claim that a threshold alert proves fraud or that monitoring is real-time.</p><Link className="text-link" to="/register">Start monitoring <ArrowRight size={15} /></Link></div>
          <div className="steps-list">
            <div><span>01</span><div><h3>Add wallet addresses</h3><p>Label the Ethereum addresses you want to keep an eye on.</p></div><Waypoints size={18} /></div>
            <div><span>02</span><div><h3>Synchronize when needed</h3><p>Request transaction history from the configured Etherscan service.</p></div><ArrowUpRight size={18} /></div>
            <div><span>03</span><div><h3>Review activity and alerts</h3><p>Filter transactions and inspect amounts above your threshold.</p></div><ShieldCheck size={18} /></div>
          </div>
        </section>
      </main>
      <footer className="landing-footer"><BrandLogo /><span>Ethereum wallet monitoring, made clear.</span><a href="https://github.com/vedant-4747/chainwatch" target="_blank" rel="noreferrer"><GitBranch size={15} /> GitHub repository <ArrowUpRight size={14} /></a><span>© {currentYear} ChainWatch</span></footer>
    </div>
  )
}
