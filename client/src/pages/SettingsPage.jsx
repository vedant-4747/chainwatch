import { useEffect, useState } from 'react'
import { Check, LogOut, Save, ShieldCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/useAuth'
import api, { getErrorMessage, mutate } from '../api/client'
import { Button, Card, PageHeader } from '../components/ui'
import { formatDate } from '../utils/format'

const thresholdPattern = /^(?:0|[1-9]\d{0,35})(?:\.\d{1,18})?$/

export function SettingsPage() {
  const { user, logout } = useAuth()
  const [threshold, setThreshold] = useState(user?.thresholdEth || '10')
  const [initialThreshold, setInitialThreshold] = useState(user?.thresholdEth || '10')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [logoutLoading, setLogoutLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const controller = new AbortController()
    api.get('/settings', { signal: controller.signal })
      .then(({ data }) => {
        setThreshold(data.data.thresholdEth)
        setInitialThreshold(data.data.thresholdEth)
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(getErrorMessage(requestError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const saveThreshold = async (event) => {
    event.preventDefault()
    setError('')
    if (!thresholdPattern.test(threshold)) {
      setError('Enter a non-negative ETH value with no more than 18 decimal places.')
      return
    }
    setSaving(true)
    try {
      const { data } = await mutate('patch', '/settings/threshold', { thresholdEth: threshold })
      setThreshold(data.data.thresholdEth)
      setInitialThreshold(data.data.thresholdEth)
      toast.success('Alert threshold updated')
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  const signOut = async () => {
    setLogoutLoading(true)
    try {
      await logout()
      toast.success('You are signed out')
      navigate('/', { replace: true })
    } catch (requestError) {
      toast.error(getErrorMessage(requestError))
    } finally {
      setLogoutLoading(false)
    }
  }

  return (
    <div className="page-content settings-page">
      <PageHeader eyebrow="PREFERENCES" title="Settings" description="Manage your transfer alert threshold and account session." />
      <Card className="settings-card">
        <div className="settings-section-head"><div className="settings-section-icon"><ShieldCheck size={18} /></div><div><h2>Alert threshold</h2><p>Flag successful transfers above this ETH amount.</p></div></div>
        <form className="threshold-form" onSubmit={saveThreshold}>
          <label className="field-label" htmlFor="threshold">Threshold amount</label>
          <div className="eth-input-wrap"><input id="threshold" className="text-input" inputMode="decimal" value={threshold} onChange={(event) => setThreshold(event.target.value)} disabled={loading} aria-describedby="threshold-help" /><span>ETH</span></div>
          <p id="threshold-help" className="field-hint">Use a non-negative decimal with up to 18 digits after the decimal point. A zero threshold flags every successful transfer with a positive amount.</p>
          <div className="threshold-notice"><InfoIcon /> This is a configurable amount rule, not a fraud verdict or a real-time alert.</div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <Button type="submit" loading={saving} disabled={loading || threshold === initialThreshold}><Save size={15} /> Save threshold</Button>
        </form>
      </Card>
      <Card className="settings-card account-card">
        <div className="settings-section-head"><div className="settings-section-icon"><Check size={18} /></div><div><h2>Account</h2><p>Your ChainWatch account details.</p></div></div>
        <div className="account-details"><div><span>Email address</span><strong>{user?.email || '—'}</strong></div><div><span>Account created</span><strong>{user?.createdAt ? formatDate(user.createdAt, { timeStyle: undefined }) : '—'}</strong></div><div><span>Session security</span><strong className="security-status"><i /> HttpOnly cookie</strong></div></div>
        <div className="account-footer"><p>Signing out clears your current session on this device.</p><Button variant="danger" loading={logoutLoading} onClick={signOut}><LogOut size={15} /> Sign out</Button></div>
      </Card>
    </div>
  )
}

function InfoIcon() {
  return <span className="info-icon-small" aria-hidden="true">i</span>
}
