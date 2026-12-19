import { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { BrandLogo } from '../components/BrandLogo'
import { Button } from '../components/ui'
import { useAuth } from '../context/useAuth'
import { getErrorMessage } from '../api/client'

export function AuthPage({ register = false }) {
  const { user, login, register: createAccount } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  if (user) return <Navigate to="/dashboard" replace />
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const normalizedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (register && !/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{10,128}$/.test(password)) {
      setError('Use 10–128 characters with at least one uppercase letter, lowercase letter and number.')
      return
    }
    if (!register && (!password || password.length > 128)) {
      setError('Enter your password.')
      return
    }
    setSubmitting(true)
    try {
      if (register) await createAccount({ email: normalizedEmail, password })
      else await login({ email: normalizedEmail, password })
      toast.success(register ? 'Your account is ready' : 'Welcome back')
      navigate(location.state?.from?.pathname || '/dashboard', { replace: true })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-top"><BrandLogo /><Link to="/">Back to home</Link></div>
      <section className="auth-card">
        <div className="auth-icon"><ShieldCheck size={20} /></div>
        <p className="eyebrow">{register ? 'CREATE YOUR ACCOUNT' : 'SECURE WORKSPACE'}</p>
        <h1>{register ? 'Start monitoring' : 'Welcome back'}</h1>
        <p className="auth-description">{register ? 'Set up a private workspace for your watched wallets.' : 'Sign in to review your wallet activity.'}</p>
        <form onSubmit={submit} noValidate>
          <label className="field-label" htmlFor="email">Email address</label>
          <input id="email" className="text-input" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          <div className="password-label"><label className="field-label" htmlFor="password">Password</label></div>
          <div className="password-input-wrap">
            <input id="password" className="text-input" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={register ? 'At least 10 characters' : 'Your password'} />
            <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
          {register && <p className="field-hint">10–128 characters, with uppercase, lowercase and a number.</p>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <Button className="auth-submit" loading={submitting} type="submit">{register ? 'Create account' : 'Log in'}</Button>
        </form>
        <p className="auth-switch">{register ? 'Already have an account?' : 'New to ChainWatch?'} <Link to={register ? '/login' : '/register'}>{register ? 'Log in' : 'Create an account'}</Link></p>
        <div className="auth-security"><ShieldCheck size={14} /> Protected by a secure, HttpOnly session cookie</div>
      </section>
    </main>
  )
}
