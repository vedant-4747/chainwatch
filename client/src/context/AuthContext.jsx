import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import api, { getErrorMessage, mutate } from '../api/client'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [sessionChecked, setSessionChecked] = useState(false)
  const location = useLocation()
  const requiresSessionCheck = /^\/(login|register|dashboard|wallets|transactions|alerts|settings)$/.test(location.pathname)

  useEffect(() => {
    if (!requiresSessionCheck || sessionChecked) return undefined

    const controller = new AbortController()
    api.get('/auth/me', { signal: controller.signal })
      .then(({ data }) => setUser(data.data.user))
      .catch((error) => {
        if (controller.signal.aborted || error.response?.status === 401) return
        toast.error(getErrorMessage(error))
      })
      .finally(() => {
        if (!controller.signal.aborted) setSessionChecked(true)
      })
    return () => controller.abort()
  }, [location.pathname, requiresSessionCheck, sessionChecked])

  const login = useCallback(async (credentials) => {
    const { data } = await mutate('post', '/auth/login', credentials)
    setUser(data.data.user)
  }, [])

  const register = useCallback(async (credentials) => {
    const { data } = await mutate('post', '/auth/register', credentials)
    setUser(data.data.user)
  }, [])

  const logout = useCallback(async () => {
    await mutate('post', '/auth/logout')
    setUser(null)
  }, [])

  const loading = requiresSessionCheck && !sessionChecked
  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
