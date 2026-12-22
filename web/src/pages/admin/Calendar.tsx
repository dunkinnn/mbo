import { Link, useSearchParams } from 'react-router'
import { addDays, addMonths, daysBetween, mondayOf } from '../../../../shared/melbourne.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMonth } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import type { PickupDay } from './drop.ts'

type CalendarData = {
  month: string
  today: string
  bookings: Omit<BookingRow, 'name' | 'total_cents'>[]
  pickups: PickupDay[]
}

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const keys = ['requested', 'quoted', 'payment_submitted', 'booked', 'completed'] as const

const countText = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

function Calendar() {
  const month = useSearchParams()[0].get('month') ?? ''
  const request = useApi<CalendarData>(`/api/admin/calendar?${new URLSearchParams({ month })}`)
  return <AdminLayout request={request}>{request.data && <Month {...request.data} />}</AdminLayout>
}

function Month({ month, today, bookings, pickups }: CalendarData) {
  const first = `${month}-01`
  const days = Array.from({ length: daysBetween(first, `${addMonths(month, 1)}-01`) }, (_, i) => addDays(first, i))

  return (
    <>
      <div className="admin-title">
        <div>
          <h1>{formatMonth(month)}</h1>
          <p className="muted">
            {countText(bookings.length, 'catering event')} and {countText(pickups.length, 'drop pickup day')}
          </p>
        </div>
        <nav className="contact-buttons" aria-label="Change month">
          <Link to={`?month=${addMonths(month, -1)}`} className="btn btn-plain" aria-label="Previous month">
            ←
          </Link>
          <Link to="/admin/calendar" className="btn btn-plain">
            This month
          </Link>
          <Link to={`?month=${addMonths(month, 1)}`} className="btn btn-plain" aria-label="Next month">
            →
          </Link>
        </nav>
      </div>

      <ul className="calendar-key">
        {keys.map((status) => (
          <li key={status}>
            <span className={`dot dot-${status}`} />
            {statusText[status].label}
          </li>
        ))}
        <li>
          <span className="dot dot-pickup" />
          Weekly drop pickup
        </li>
      </ul>

      <section className="panel calendar" aria-label={formatMonth(month)}>
        <div className="calendar-weekdays" aria-hidden="true">
          {weekdays.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        <ol>
          {days.map((day, index) => {
            const events = bookings.filter((booking) => booking.event_date === day)
            const pickup = pickups.find((other) => other.day === day)
            const empty = !events.length && !pickup
            return (
              <li
                key={day}
                className={empty ? 'empty' : undefined}
                aria-current={day === today ? 'date' : undefined}
                style={index ? undefined : { gridColumnStart: daysBetween(mondayOf(day), day) + 1 }}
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
                    {event.occasion} · {event.guests}
                    <span className="visually-hidden"> guests, {statusText[event.status].label}</span>
                  </Link>
                ))}
                {pickup && (
                  <Link to={`/admin/drop?week=${pickup.week_id}`} className="day-event">
                    Drop pickup · {pickup.orders}
                    <span className="visually-hidden"> paid orders</span>
                  </Link>
                )}
              </li>
            )
          })}
        </ol>
        {!bookings.length && !pickups.length && <p className="calendar-none">Nothing in this month yet.</p>}
      </section>
    </>
  )
}

export default Calendar
