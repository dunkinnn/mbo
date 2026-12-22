import { Link, useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../../shared/status.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import SearchBox from './SearchBox.tsx'
import StatusBadge from './StatusBadge.tsx'

type List = { bookings: BookingRow[]; counts: Partial<Record<BookingStatus, number>> }

const tabs = ['requested', 'quoted', 'payment_submitted', 'booked', 'completed'] as const

function Bookings() {
  const [params] = useSearchParams()
  const status = params.get('status') ?? ''
  const search = params.get('q') ?? ''
  const request = useApi<List>(`/api/admin/bookings?${new URLSearchParams({ status, q: search })}`)
  const { bookings = [], counts = {} } = request.data ?? {}
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)

  const tabLink = (tab: string) => {
    const next = new URLSearchParams(tab && { status: tab })
    if (search) next.set('q', search)
    return `/admin/bookings?${next}`
  }

  return (
    <AdminLayout request={request}>
      <div className="admin-title">
        <div>
          <h1>Bookings</h1>
          <p className="muted">Every catering request, from first message to the day of the event.</p>
        </div>
        <Link to="/admin/bookings/new" className="btn btn-main in-sidebar">
          New booking
        </Link>
      </div>

      <section className="panel booking-table">
        <div className="table-bar">
          <nav className="tabs" aria-label="Filter by status">
            <Link to={tabLink('')} aria-current={status ? undefined : 'page'}>
              All <span>{total}</span>
            </Link>
            {tabs.map((tab) => (
              <Link key={tab} to={tabLink(tab)} aria-current={status === tab ? 'page' : undefined}>
                {statusText[tab].label} <span>{counts[tab] ?? 0}</span>
              </Link>
            ))}
          </nav>
          <SearchBox label="Search bookings" placeholder="Search name or MBO number" />
        </div>
        {bookings.length ? (
          <table>
            <thead>
              <tr>
                <th>Booking</th>
                <th>Customer</th>
                <th>Occasion</th>
                <th>Event date</th>
                <th>Guests</th>
                <th>Total</th>
                <th>Status</th>
                <th>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((row) => (
                <tr key={row.ref}>
                  <td data-label="Booking">
                    <strong>{row.ref}</strong>
                  </td>
                  <td data-label="Customer">{row.name}</td>
                  <td data-label="Occasion">{row.occasion}</td>
                  <td data-label="Event date">{formatEventDate(row.event_date)}</td>
                  <td data-label="Guests">{row.guests}</td>
                  <td data-label="Total">
                    <strong>{formatMoney(row.total_cents)}</strong>
                  </td>
                  <td data-label="Status">
                    <StatusBadge status={row.status} />
                  </td>
                  <td>
                    <Link to={`/admin/bookings/${row.ref}`} className="btn btn-plain btn-icon">
                      <ActionLabel action={statusText[row.status].action} of={row.ref} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="table-empty muted" role="status">
            {search || status ? 'No bookings match. Try another tab or search.' : 'No bookings yet.'}
          </p>
        )}
      </section>
      <p className="muted workflow">
        How a booking moves: <strong>Needs reply</strong> → you confirm the menu →{' '}
        <strong>Waiting for payment</strong> → the customer pays by PayID → <strong>Payment to check</strong> → you
        confirm it → <strong>Paid and booked</strong> → <strong>Completed</strong>.
      </p>
    </AdminLayout>
  )
}

export default Bookings
