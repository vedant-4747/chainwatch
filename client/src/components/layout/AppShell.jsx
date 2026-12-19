import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Menu, Settings, WalletCards, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useAuth } from '../../context/useAuth'
import { BrandLogo } from '../BrandLogo'
import { Button } from '../ui'

const liveItems = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/wallets', label: 'Wallets', icon: WalletCards },
  { to: '/transactions', label: 'Transactions', icon: Activity },
  { to: '/alerts', label: 'Alerts', icon: Bell },
]
const demoItems = [
  { to: '/demo', label: 'Overview', icon: LayoutDashboard },
  { to: '/demo/wallets', label: 'Wallets', icon: WalletCards },
  { to: '/demo/transactions', label: 'Transactions', icon: Activity },
  { to: '/demo/alerts', label: 'Alerts', icon: Bell },
]

export function AppShell({ demo = false }) {
  const { user, logout } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const navItems = demo ? demoItems : liveItems

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('You are signed out')
      navigate('/', { replace: true })
    } catch (error) {
      toast.error(error.response?.data?.error?.message || 'Could not sign out. Please try again.')
    }
  }

  const sidebar = (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
      <div className="sidebar-brand">
        <BrandLogo to={demo ? '/demo' : '/dashboard'} compact={collapsed} />
        <button className="icon-button collapse-button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
        <button className="icon-button mobile-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation"><X size={18} /></button>
      </div>
      {demo && <div className="demo-sidebar-tag">READ-ONLY DEMO</div>}
      <nav className="sidebar-nav" aria-label="Main navigation">
        <span className="nav-section-label">{collapsed ? 'MENU' : 'Workspace'}</span>
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/dashboard' || to === '/demo'} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`} title={collapsed ? label : undefined}>
            <Icon size={18} /><span>{label}</span>
          </NavLink>
        ))}
        {!demo && <NavLink to="/settings" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}><Settings size={18} /><span>Settings</span></NavLink>}
      </nav>
      <div className="sidebar-bottom">
        {demo ? (
          <Button className="sidebar-exit" variant={collapsed ? 'secondary' : 'ghost'} onClick={() => navigate('/')} title="Exit demo">
            <X size={17} />{!collapsed && 'Exit demo'}
          </Button>
        ) : (
          <>
            <div className="profile-block"><span className="avatar">{(user?.email || 'U')[0].toUpperCase()}</span><div><strong>{user?.email}</strong><span>Personal account</span></div></div>
            <button className="nav-link logout-link" onClick={handleLogout}><LogOut size={18} /><span>Sign out</span></button>
          </>
        )}
      </div>
    </aside>
  )

  const title = [...liveItems, ...demoItems, { to: '/settings', label: 'Settings' }]
    .find((item) => item.to === location.pathname)?.label || 'Workspace'

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
      {sidebar}
      <div className={`app-main ${collapsed ? 'main-collapsed' : ''}`}>
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
          {collapsed && <button className="icon-button sidebar-expand" onClick={() => setCollapsed(false)} aria-label="Expand sidebar" title="Expand sidebar"><ChevronRight size={17} /></button>}
          <div className="topbar-title">{title}</div>
          {demo ? (
            <span className="demo-indicator"><span /> Demo mode <span className="demo-separator">·</span> Synthetic data</span>
          ) : (
            <div className="topbar-account"><span className="online-dot" /> Session protected</div>
          )}
        </header>
        <main className="workspace-main"><Outlet /></main>
      </div>
    </div>
  )
}
