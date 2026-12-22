import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router'
import logo from '../../assets/logo.jpg'
import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import { useApi, type Loadable } from '../../lib/api.ts'
import { useAction } from './use-action.ts'

type Props = {
  // The page's request, which shows if the owner is still signed in.
  request: Loadable<unknown> & { reload: () => void }
  children: ReactNode
}

type Counts = Record<'bookings' | 'orders' | 'notifications', number>

const links: { path: string; label: string; icon: IconName; count?: keyof Counts; about?: string }[] = [
  { path: '', label: 'Dashboard', icon: 'home' },
  { path: 'bookings', label: 'Bookings', icon: 'board', count: 'bookings', about: 'to do' },
  { path: 'calendar', label: 'Calendar', icon: 'calendar' },
  { path: 'menu', label: 'Menu & prices', icon: 'list' },
  { path: 'drop', label: 'Weekly drop', icon: 'star', count: 'orders', about: 'payments to check' },
  { path: 'customers', label: 'Customers', icon: 'people' },
  { path: 'notifications', label: 'Notifications', icon: 'bell', count: 'notifications', about: 'unread' },
  { path: 'settings', label: 'Settings', icon: 'settings' },
]

const REFRESH_MS = 60_000

function AdminLayout({ request, children }: Props) {
  const navigate = useNavigate()
  const page = useLocation().pathname.split('/')[2] ?? ''
  const [open, setOpen] = useState(false)
  const { busy, error, send } = useAction(() => navigate('/admin/login', { replace: true }))

  const { data: counts, reload } = useApi<Counts>('/api/admin/counts')

  // Counts again after each change, and every minute while the page is open.
  useEffect(() => {
    if (request.data) reload()
    const timer = setInterval(() => !document.hidden && reload(), REFRESH_MS)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload changes on every render
  }, [request.data])

  if (request.failed && request.status === 401) return <Navigate to="/admin/login" replace />

  return (
    <div className="admin-shell">
      <title>{`${links.find(({ path }) => path === page)?.label} | MBO Kitchen`}</title>
      <header className="admin-side">
        <Link to="/admin" className="admin-brand">
          <img src={logo} alt="" width="36" height="36" />
          <span>
            <strong>MBO Kitchen</strong>
            <small>Catering admin</small>
          </span>
        </Link>
        <button
          type="button"
          className="btn btn-plain admin-menu"
          aria-expanded={open}
          aria-controls="admin-nav"
          onClick={() => setOpen(!open)}
        >
          Menu
          {Boolean(counts?.notifications) && (
            <span className="nav-count">
              {counts?.notifications}
              <span className="visually-hidden"> unread notifications</span>
            </span>
          )}
        </button>
        <nav id="admin-nav" aria-label="Main" className={open ? 'open' : undefined}>
          {links.map(({ path, label, icon, count, about }) => (
            <NavLink key={path} to={path ? `/admin/${path}` : '/admin'} end={!path} onClick={() => setOpen(false)}>
              <Icon name={icon} size={18} />
              {label}
              {count && Boolean(counts?.[count]) && (
                <span className="nav-count">
                  {counts?.[count]}
                  <span className="visually-hidden"> {about}</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="btn btn-danger" disabled={busy} onClick={() => send('/logout')}>
          Sign out
        </button>
      </header>
      <main className="admin-main">
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        {request.failed && (
          <div className="panel admin-failed" role="alert">
            <p>
              {request.status === 404 ? 'We could not find that. Check the number.' : 'This page could not load.'}
            </p>
            {request.status !== 404 && (
              <button type="button" className="btn btn-plain" onClick={request.reload}>
                Try again
              </button>
            )}
          </div>
        )}
        {!request.data && !request.failed && <p role="status">Loading...</p>}
        {request.data !== undefined && children}
      </main>
    </div>
  )
}

export default AdminLayout
