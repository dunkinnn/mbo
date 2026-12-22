import { Link, useNavigate, useSearchParams } from 'react-router'
import { addDays, addMonths, daysBetween, mondayOf } from '../../../../shared/melbourne.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMonth } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import type { PickupDay } from './drop.ts'
import PageTitle from './PageTitle.tsx'
import { card } from './styles.ts'

type CalendarData = {
  month: string
  today: string
  // The first booking or order, up to the last event or a year ahead.
  first_month: string
  last_month: string
  bookings: Omit<BookingRow, 'name' | 'total_cents'>[]
  pickups: PickupDay[]
}

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const keys = ['requested', 'quoted', 'payment_submitted', 'booked', 'completed'] as const

const blanks = (count: number) =>
  Array.from({ length: count }, (_, i) => <li key={`blank-${i}`} className="empty" aria-hidden="true" />)

const countText = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

// Also lists a month outside the range when its address is opened.
const monthsBetween = (first: string, last: string, open: string) => {
  const months = open < first ? [open] : []
  for (let month = first; month <= last; month = addMonths(month, 1)) months.push(month)
  return open > last ? [...months, open] : months
}

function Calendar() {
  const month = useSearchParams()[0].get('month') ?? ''
  const request = useApi<CalendarData>(`/api/admin/calendar?${new URLSearchParams({ month })}`)
  return <AdminLayout request={request}>{request.data && <Month {...request.data} />}</AdminLayout>
}

function Month({ month, today, first_month, last_month, bookings, pickups }: CalendarData) {
  const navigate = useNavigate()
  const months = monthsBetween(first_month, last_month, month)
  const first = `${month}-01`
  const days = Array.from({ length: daysBetween(first, `${addMonths(month, 1)}-01`) }, (_, i) => addDays(first, i))
  const before = daysBetween(mondayOf(first), first)
  const after = (7 - ((before + days.length) % 7)) % 7
  const shown = keys.filter((status) => bookings.some((booking) => booking.status === status))
  const summary = [
    bookings.length && countText(bookings.length, 'catering event'),
    pickups.length && countText(pickups.length, 'pickup day'),
  ].filter(Boolean)
  const years = [...new Set(months.map((other) => other.slice(0, 4)))]

  return (
    <>
      <PageTitle title="Calendar" note={summary.join(' · ') || 'Nothing planned this month'}>
        <label className="fld">
          <span className="visually-hidden">Show month</span>
          <select
            value={month}
            onChange={(e) => navigate(`?month=${e.target.value}`)}
          >
            {years.map((year) => (
              <optgroup key={year} label={year}>
                {months
                  .filter((other) => other.startsWith(year))
                  .map((other) => (
                    <option key={other} value={other}>
                      {formatMonth(other)}
                      {other === today.slice(0, 7) && ' (this month)'}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
      </PageTitle>

      <section className={`${card} calendar`} aria-label={formatMonth(month)}>
        {summary.length > 0 && (
          <ul className="calendar-key">
            {shown.map((status) => (
              <li key={status}>
                <span className={`dot dot-${status}`} />
                {statusText[status].label}
              </li>
            ))}
            {pickups.length > 0 && (
              <li>
                <span className="dot dot-pickup" />
                Weekly drop pickup
              </li>
            )}
          </ul>
        )}
        <div className="calendar-weekdays" aria-hidden="true">
          {weekdays.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <ol>
          {blanks(before)}
          {days.map((day, index) => {
            const events = bookings.filter((booking) => booking.event_date === day)
            const pickup = pickups.find((other) => other.day === day)
            const empty = !events.length && !pickup
            return (
              <li
                key={day}
                className={empty ? 'empty' : undefined}
                aria-current={day === today ? 'date' : undefined}
              >
                <span className="day-name">{formatEventDate(day)}</span>
                <span className="day-number" aria-hidden="true">
                  {index + 1}
                </span>
                {events.map((event) => (
                  <Link
                    key={event.ref}
                    to={`/admin/bookings/${event.ref}`}
                    className={`day-event day-event-${event.status}`}
                  >
                    <strong className="font-semibold">{event.occasion}</strong>{' '}
                    <span>{event.guests} guests</span>
                    <span className="visually-hidden">, {statusText[event.status].label}</span>
                  </Link>
                ))}
                {pickup && (
                  <Link to={`/admin/drop?week=${pickup.week_id}`} className="day-event day-event-pickup">
                    <strong className="font-semibold">Drop pickup</strong>{' '}
                    <span>{countText(pickup.orders, 'paid order')}</span>
                  </Link>
                )}
              </li>
            )
          })}
          {blanks(after)}
        </ol>
        {!bookings.length && !pickups.length && <p className="calendar-none">Nothing in this month yet.</p>}
      </section>
    </>
  )
}

export default Calendar
