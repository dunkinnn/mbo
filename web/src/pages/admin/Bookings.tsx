import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { daysBetween, melbourneDate } from '../../../../shared/melbourne.ts'
import type { BookingStatus } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney, initials } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import SearchBox from './SearchBox.tsx'
import StatusBadge from './StatusBadge.tsx'

type List = { bookings: BookingRow[]; counts: Partial<Record<BookingStatus, number>> }

const tabs = ['requested', 'quoted', 'payment_submitted', 'booked', 'completed'] as const

const steps = {
  requested: 'You check the request and confirm the menu.',
  quoted: 'The customer pays the deposit by PayID.',
  payment_submitted: 'You find the payment in your bank and confirm it.',
  booked: 'You prepare the food for the event.',
  completed: 'The event is done.',
}

const daysText = (days: number) => {
  if (days < 0) return 'Past'
  if (days < 2) return days ? 'Tomorrow' : 'Today'
  return `In ${days} days`
}

type TabProps = { to: string; active: boolean; label: string; count: number }

function Tab({ to, active, label, count }: TabProps) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex min-h-11 flex-none items-center gap-2 rounded-xl px-3 text-sm font-semibold no-underline -outline-offset-3 ${
        active ? 'bg-ink text-white' : 'text-body hover:bg-cream hover:text-ink'
      }`}
    >
      {label}
      <span className={`text-[13px] font-medium ${active ? 'text-white' : 'text-muted'}`}>{count}</span>
    </Link>
  )
}

const cell = 'block p-0 desk:table-cell desk:px-5 desk:py-4 desk:align-middle'

function Row({ row, today }: { row: BookingRow; today: string }) {
  const { action } = statusText[row.status]

  return (
    <tr className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3 border-t border-line p-4 first:border-t-0 hover:bg-cream desk:table-row desk:p-0 desk:first:border-t">
      <td className={cell}>
        <span className="flex items-center gap-3">
          <span className="initials" aria-hidden="true">
            {initials(row.name)}
          </span>
          <span className="grid min-w-0">
            <strong className="font-semibold wrap-anywhere">{row.name}</strong>
            <span className="text-sm text-muted">{row.ref}</span>
          </span>
        </span>
      </td>
      <td className={`${cell} row-start-2`}>
        <span className="block font-medium">{row.occasion}</span>
        <span className="text-sm text-muted">{row.guests} guests</span>
      </td>
      <td className={`${cell} row-start-2 text-right desk:text-left`}>
        <span className="block font-medium">{formatEventDate(row.event_date)}</span>
        <span className="text-sm text-muted">{daysText(daysBetween(today, row.event_date))}</span>
      </td>
      <td className={`${cell} col-start-2 row-start-1 text-right desk:text-left`}>
        <strong className="text-base tabular-nums">{formatMoney(row.total_cents)}</strong>
      </td>
      <td className={`${cell} col-span-2`}>
        <StatusBadge status={row.status} />
      </td>
      <td className={`${cell} col-span-2 desk:text-right`}>
        <Link
          to={`/admin/bookings/${row.ref}`}
          className="btn-icon relative inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#d7d7d2] bg-surface font-semibold text-ink no-underline hover:border-blue hover:bg-blue-soft hover:text-blue desk:w-11"
        >
          <ActionLabel action={action} of={row.ref} />
        </Link>
      </td>
    </tr>
  )
}

function Bookings() {
  const [params] = useSearchParams()
  const status = params.get('status') ?? ''
  const search = params.get('q') ?? ''
  const request = useApi<List>(`/api/admin/bookings?${new URLSearchParams({ status, q: search })}`)
  const { bookings = [], counts = {} } = request.data ?? {}
  const [today] = useState(() => melbourneDate(Date.now()))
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

      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/4%),0_8px_24px_rgb(0_0_0/4%)]">
        <div className="flex flex-wrap-reverse items-center justify-between gap-3 border-b border-line p-4">
          <nav className="flex max-w-full gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Filter by status">
            <Tab to={tabLink('')} active={!status} label="All" count={total} />
            {tabs.map((tab) => (
              <Tab
                key={tab}
                to={tabLink(tab)}
                active={status === tab}
                label={statusText[tab].label}
                count={counts[tab] ?? 0}
              />
            ))}
          </nav>
          <div className="relative w-full desk:w-60">
            <Icon name="search" size={18} className="pointer-events-none absolute top-3.5 left-3 text-muted" />
            <SearchBox
              label="Search bookings by name or MBO number"
              placeholder="Name or MBO number"
              className="min-h-11 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-10 font-sans text-base text-ink desk:text-[15px]"
            />
          </div>
        </div>
        {bookings.length ? (
          <table className="block w-full border-collapse desk:table">
            <thead className="hidden desk:table-header-group">
              <tr>
                {['Customer', 'Event', 'Date', 'Total', 'Status', 'Actions'].map((name) => (
                  <th
                    key={name}
                    className="px-5 py-3 text-left text-[13px] font-semibold text-muted last:text-right"
                  >
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="block desk:table-row-group">
              {bookings.map((row) => (
                <Row key={row.ref} row={row} today={today} />
              ))}
            </tbody>
          </table>
        ) : (
          <div className="grid justify-items-center gap-2 px-5 py-14 text-center" role="status">
            <span className="mb-2 grid size-14 place-items-center rounded-full bg-blue-soft text-blue">
              <Icon name={search ? 'search' : 'calendar'} size={24} />
            </span>
            <p className="text-lg font-semibold">
              {search || status ? 'No bookings match' : 'No bookings yet'}
            </p>
            <p className="max-w-sm text-muted">
              {search || status
                ? 'Try another filter, or check the name or MBO number.'
                : 'New catering requests from the website show here.'}
            </p>
            {(search || status) && (
              // Reloading also empties the search box.
              <Link to="/admin/bookings" reloadDocument className="btn btn-plain mt-3">
                Show all bookings
              </Link>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="steps-title" className="grid gap-3">
        <h2 id="steps-title">How a booking moves</h2>
        <ol className="grid gap-3 p-0 desk:grid-cols-5">
          {tabs.map((tab) => (
            <li key={tab} className="grid content-start justify-items-start gap-2 border-t-2 border-line pt-3">
              <StatusBadge status={tab} />
              <span className="text-sm text-muted">{steps[tab]}</span>
            </li>
          ))}
        </ol>
      </section>
    </AdminLayout>
  )
}

export default Bookings
