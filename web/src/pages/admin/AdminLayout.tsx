import type { ReactNode } from 'react'
import { Link, Navigate, NavLink, useNavigate } from 'react-router'
import logo from '../../assets/logo.jpg'
import type { Loadable } from '../../lib/api.ts'
import { useAction } from './use-action.ts'

type Props = {
  // The page's request, which shows if the owner is still signed in.
  request: Loadable<unknown> & { reload: () => void }
  children: ReactNode
}

function AdminLayout({ request, children }: Props) {
  const navigate = useNavigate()
  const { busy, error, send } = useAction(() => navigate('/admin/login', { replace: true }))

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
          <NavLink to="/admin/bookings">Bookings</NavLink>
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
              {request.status === 404 ? 'There is no booking with that number.' : 'This page could not load.'}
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
