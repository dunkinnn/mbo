import { useEffect, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useNavigate } from 'react-router'
import logo from '../../assets/logo.jpg'
import { useApi, type Loadable } from '../../lib/api.ts'
import { useAction } from './use-action.ts'

type Props = {
  // The page's request, which shows if the owner is still signed in.
  request: Loadable<unknown> & { reload: () => void }
  children: ReactNode
}

const links = [
  { path: 'bookings', label: 'Bookings', count: 'bookings', about: 'to do' },
  { path: 'drop', label: 'Weekly drop', count: 'orders', about: 'payments to check' },
  { path: 'notifications', label: 'Notifications', count: 'notifications', about: 'unread' },
] as const

type Counts = Record<(typeof links)[number]['count'], number>

const REFRESH_MS = 60_000

function AdminLayout({ request, children }: Props) {
  const navigate = useNavigate()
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
      <header className="admin-side">
        <Link to="/admin/bookings" className="admin-brand">
          <img src={logo} alt="" width="36" height="36" />
          <span>
            <strong>MBO Kitchen</strong>
            <small>Catering admin</small>
          </span>
        </Link>
        <nav aria-label="Main">
          {links.map(({ path, label, count, about }) => (
            <NavLink key={path} to={`/admin/${path}`}>
              {label}
              {Boolean(counts?.[count]) && (
                <span className="nav-count">
                  {counts?.[count]}
                  <span className="visually-hidden"> {about}</span>
                </span>
              )}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="btn btn-plain" disabled={busy} onClick={() => send('/logout')}>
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
