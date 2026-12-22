import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router'
import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import { useApi, type Loadable } from '../../lib/api.ts'
import { useSite } from '../../lib/site.ts'
import AccountLinks from './AccountLinks.tsx'
import AccountMenu from './AccountMenu.tsx'
import { card } from './styles.ts'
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
  { path: 'dishes', label: 'Menu list', icon: 'book' },
  { path: 'menu', label: 'Menu & prices', icon: 'list' },
  { path: 'drop', label: 'Weekly drop', icon: 'star', count: 'orders', about: 'payments to check' },
  { path: 'customers', label: 'Customers', icon: 'people' },
  { path: 'notifications', label: 'Notifications', icon: 'bell', count: 'notifications', about: 'unread' },
]

// Names the pages under a menu link, and other addresses there are booking or order numbers.
const subPages: Record<string, string> = { new: 'New booking', menu: 'Weekly drop menu' }

const REFRESH_MS = 60_000

function AdminLayout({ request, children }: Props) {
  const navigate = useNavigate()
  const { logo } = useSite()
  const [page = '', subPage] = useLocation().pathname.split('/').slice(2)
  // Settings opens from the account menu, so it is not in the links.
  const section = links.find(({ path }) => path === page)?.label ?? 'Settings'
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

  const logOut = () => send('/logout')

  if (request.failed && request.status === 401) return <Navigate to="/admin/login" replace />

  return (
    <div className="admin-shell">
      <title>{`${(subPage && subPages[subPage]) || section} | MBO Kitchen`}</title>
      <header className="admin-side" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
        <Link to="/admin" className="admin-brand">
          <img src={logo} alt="" width="36" height="36" />
          <span>
            <strong>MBO Kitchen</strong>
            <small>Catering admin</small>
          </span>
        </Link>
        <button
          type="button"
          className="admin-menu"
          aria-expanded={open}
          aria-controls="admin-nav"
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? 'close' : 'menu'} size={24} />
          <span className="visually-hidden">Menu</span>
          {!open && Boolean(counts?.notifications) && (
            <span className="nav-dot">
              <span className="visually-hidden">, {counts?.notifications} unread notifications</span>
            </span>
          )}
        </button>
        <nav id="admin-nav" aria-label="Main" className={open ? 'open' : undefined}>
          {links.map(({ path, label, icon, count, about }) => (
            <NavLink key={path} to={path ? `/admin/${path}` : '/admin'} end={!path} onClick={() => setOpen(false)}>
              <Icon name={icon} size={18} />
              {label}
              {count && Boolean(counts?.[count]) && (
                <span className={count === 'notifications' ? 'nav-dot' : 'nav-count'}>
                  <span className={count === 'notifications' ? 'visually-hidden' : undefined}>{counts?.[count]}</span>
                  <span className="visually-hidden"> {about}</span>
                </span>
              )}
            </NavLink>
          ))}
          <ul className="nav-account">
            <AccountLinks busy={busy} onOpen={() => setOpen(false)} onLogOut={logOut} />
          </ul>
        </nav>
        <AccountMenu busy={busy} onLogOut={logOut} />
      </header>
      <main className="admin-main">
        {subPage && (
          <Link to={`/admin/${page}`} className="-mb-3 inline-flex min-h-11 items-center gap-1 justify-self-start text-sm font-semibold text-muted no-underline hover:text-ink">
            <Icon name="back" size={16} />
            Back to {section}
          </Link>
        )}
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        {request.failed && (
          <div className={`${card} grid justify-items-start gap-4 p-5`} role="alert">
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
        {!request.data && !request.failed && (
          <div role="status" className="grid animate-pulse gap-5 motion-reduce:animate-none">
            <span className="visually-hidden">Loading...</span>
            <span className="h-9 w-56 rounded-lg bg-soft" />
            <span className="h-24 rounded-2xl bg-soft" />
            <span className="h-72 rounded-2xl bg-soft" />
          </div>
        )}
        {request.data !== undefined && children}
      </main>
    </div>
  )
}

export default AdminLayout
