import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { BookingStatus } from '../../../../shared/status.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import StatusBadge from './StatusBadge.tsx'

type List = { bookings: BookingRow[]; counts: Partial<Record<BookingStatus, number>> }

const tabs = ['requested', 'quoted', 'payment_submitted', 'booked', 'completed'] as const

function Bookings() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const search = params.get('q') ?? ''
  const [typed, setTyped] = useState(search)
  const request = useApi<List>(`/api/admin/bookings?${new URLSearchParams({ status, q: search })}`)
  const { bookings = [], counts = {} } = request.data ?? {}
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)

  // Waits until the owner stops typing before searching.
  useEffect(() => {
    if (typed === search) return
    const timer = setTimeout(
      () =>
        setParams(
          (old) => {
            if (typed) old.set('q', typed)
            else old.delete('q')
            return old
          },
          { replace: true },
        ),
      300,
    )
    return () => clearTimeout(timer)
  }, [typed, search, setParams])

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
        <input
          type="search"
          aria-label="Search bookings"
          placeholder="Search name or MBO number"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
        />
      </div>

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

      {bookings.length ? (
        <section className="panel booking-table">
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
                  <span className="visually-hidden">Action</span>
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
                    <Link to={`/admin/bookings/${row.ref}`} className="btn btn-plain">
                      {statusText[row.status].action}
                      <span className="visually-hidden"> {row.ref}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <p className="panel" role="status">
          {search || status ? 'No bookings match. Try another tab or search.' : 'No bookings yet.'}
        </p>
      )}
    </AdminLayout>
  )
}

export default Bookings
