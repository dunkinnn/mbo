import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { daysBetween, melbourneDate } from '../../../../shared/melbourne.ts'
import type { BookingStatus } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import PageTitle from './PageTitle.tsx'
import Person from './Person.tsx'
import SearchBox from './SearchBox.tsx'
import StatusBadge from './StatusBadge.tsx'
import Steps from './Steps.tsx'
import { cell, iconButton } from './styles.ts'
import { Empty, Table, TableCard, TableRow } from './Table.tsx'

type List = { bookings: BookingRow[]; counts: Partial<Record<BookingStatus, number>> }

const filters = ['requested', 'quoted', 'payment_submitted', 'booked', 'completed'] as const

const steps: [BookingStatus, string][] = [
  ['requested', 'You check the request and confirm the menu.'],
  ['quoted', 'The customer pays the deposit by PayID.'],
  ['payment_submitted', 'You find the payment in your bank and confirm it.'],
  ['booked', 'You prepare the food for the event.'],
  ['completed', 'The event is done.'],
]

const daysText = (days: number) => {
  if (days < 0) return 'Past'
  if (days < 2) return days ? 'Tomorrow' : 'Today'
  return `In ${days} days`
}

function Row({ row, today }: { row: BookingRow; today: string }) {
  const { action } = statusText[row.status]

  return (
    <TableRow>
      <td className={cell}>
        <Person name={row.name} note={row.ref} />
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
        <Link to={`/admin/bookings/${row.ref}`} className={`${iconButton} w-full`}>
          <ActionLabel action={action} of={row.ref} />
        </Link>
      </td>
    </TableRow>
  )
}

function Bookings() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const search = params.get('q') ?? ''
  const request = useApi<List>(`/api/admin/bookings?${new URLSearchParams({ status, q: search })}`)
  const { bookings = [], counts = {} } = request.data ?? {}
  const [today] = useState(() => melbourneDate(Date.now()))
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0)

  const show = (id: string) =>
    setParams((old) => {
      if (id) old.set('status', id)
      else old.delete('status')
      return old
    })

  return (
    <AdminLayout request={request}>
      <PageTitle title="Bookings" note="Every catering request, from first message to the day of the event.">
        <Link to="/admin/bookings/new" className="btn btn-main gap-2">
          <Icon name="plus" size={16} strokeWidth={2.5} />
          New booking
        </Link>
      </PageTitle>

      <TableCard
        label="Bookings"
        bar={
          <>
            <label className="fld w-full sm:w-auto">
              <span className="visually-hidden">Filter bookings</span>
              <select value={status} onChange={(e) => show(e.target.value)}>
                <option value="">All bookings ({total})</option>
                {filters.map((id) => (
                  <option key={id} value={id}>
                    {statusText[id].label} ({counts[id] ?? 0})
                  </option>
                ))}
              </select>
            </label>
            <SearchBox label="Search bookings by name or MBO number" placeholder="Name or MBO number" />
          </>
        }
      >
        {bookings.length ? (
          <Table headings={['Customer', 'Event', 'Date', 'Total', 'Status', 'Actions']}>
            {bookings.map((row) => (
              <Row key={row.ref} row={row} today={today} />
            ))}
          </Table>
        ) : (
          <Empty
            icon={search ? 'search' : 'calendar'}
            title={search || status ? 'No bookings match' : 'No bookings yet'}
            text={
              search || status
                ? 'Try another filter, or check the name or MBO number.'
                : 'New catering requests from the website show here.'
            }
          >
            {(search || status) && (
              // Reloading also empties the search box.
              <Link to="/admin/bookings" reloadDocument className="btn btn-plain mt-3">
                Show all bookings
              </Link>
            )}
          </Empty>
        )}
      </TableCard>

      <Steps title="How a booking moves" steps={steps} />
    </AdminLayout>
  )
}

export default Bookings
