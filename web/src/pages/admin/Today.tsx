import { Link } from 'react-router'
import type { Method } from '../../../../shared/booking.ts'
import { daysBetween } from '../../../../shared/melbourne.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatLongDay, formatMoney, formatMonth, formatTime } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import type { PickupDay } from './drop.ts'
import PrepList from './PrepList.tsx'

type SentPayment = { amount_cents: number | null; receipt_no: string | null }

type BoardBooking = BookingRow & SentPayment & { serve_time: string; method: Method }

type DropPayment = SentPayment & { ref: string; name: string; pickup_day: string; total_cents: number }

type Month = {
  month: string
  catering_cents: number
  events: number
  guests: number
  drop_cents: number
  orders: number
}

type TodayData = {
  today: string
  board: BoardBooking[]
  drops: DropPayment[]
  pickups: PickupDay[]
  next: (BoardBooking & { prep: string[] }) | null
  months: Month[]
}

const columns = ['requested', 'quoted', 'payment_submitted', 'booked'] as const

const COMING_UP = 5

const greeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning, chef'
  return hour < 18 ? 'Good afternoon, chef' : 'Good evening, chef'
}

const inDays = (today: string, date: string) => {
  const days = daysBetween(today, date)
  if (days === 0) return 'today'
  return days === 1 ? 'tomorrow' : `in ${days} days`
}

function Today() {
  const request = useApi<TodayData>('/api/admin/today')
  return <AdminLayout request={request}>{request.data && <Board data={request.data} />}</AdminLayout>
}

function Board({ data }: { data: TodayData }) {
  const { today, board, drops, pickups, next, months } = data
  const requests = board.filter((booking) => booking.status === 'requested').length

  return (
    <>
      <div className="admin-title">
        <div>
          <p className="muted">{formatLongDay(today)}</p>
          <h1>{greeting()}</h1>
        </div>
        <p className="muted">
          {requests ? `${requests} ${requests === 1 ? 'request needs' : 'requests need'} a reply` : 'No requests waiting'}
          {next && ` · next event ${inDays(today, next.event_date)}`}
        </p>
      </div>

      <div className="booking-columns">
        <NextEvent next={next} today={today} />
        <ThisMonth months={months} />
      </div>

      <section className="board" aria-labelledby="board-title">
        <h2 id="board-title">Booking board</h2>
        <div className="board-columns">
          {columns.map((status) => {
            const bookings = board.filter((booking) => booking.status === status)
            const orders = status === 'payment_submitted' ? drops : []
            const count = bookings.length + orders.length
            return (
              <section key={status} aria-label={statusText[status].label}>
                <h3>
                  <span className={`dot dot-${status}`} />
                  {statusText[status].label} <span className="badge">{count}</span>
                </h3>
                {bookings.map((booking) => (
                  <Card
                    key={booking.ref}
                    title={booking.occasion}
                    total={booking.total_cents}
                    lines={[
                      `${booking.name} · ${booking.ref}`,
                      `${formatEventDate(booking.event_date)} · ${booking.guests} guests`,
                    ]}
                    payment={booking}
                    to={`/admin/bookings/${booking.ref}`}
                    action={statusText[status].action}
                    reference={booking.ref}
                    main={status === 'requested' || status === 'payment_submitted'}
                  />
                ))}
                {orders.map((order) => (
                  <Card
                    key={order.ref}
                    title="Weekly drop"
                    total={order.total_cents}
                    lines={[`${order.name} · ${order.ref}`, `${formatEventDate(order.pickup_day)} pickup`]}
                    payment={order}
                    to={`/admin/drop/${order.ref}`}
                    action="Check payment"
                    reference={order.ref}
                    main
                  />
                ))}
                {!count && <p className="board-empty">Nothing here right now</p>}
              </section>
            )
          })}
        </div>
      </section>

      <div className="booking-columns">
        <Revenue months={months} />
        <ComingUp board={board} pickups={pickups} today={today} />
      </div>
    </>
  )
}

function NextEvent({ next, today }: Pick<TodayData, 'next' | 'today'>) {
  if (!next)
    return (
      <section className="panel">
        <h2>Next up</h2>
        <p>No booked events yet. The next one shows here once its deposit is confirmed.</p>
      </section>
    )
  return (
    <section className="panel" aria-labelledby="next-title">
      <div className="admin-title">
        <div>
          <span className="badge badge-quoted">Next up · {inDays(today, next.event_date)}</span>
          <h2 id="next-title" className="next-title">
            {formatEventDate(next.event_date)} · {next.occasion}
          </h2>
          <p className="muted">
            {next.name} · {next.ref} · {next.method === 'pickup' ? 'Pickup' : 'Delivery'} at{' '}
            {formatTime(next.serve_time)}
          </p>
        </div>
        <dl className="next-numbers">
          <div>
            <dt>Guests</dt>
            <dd>{next.guests}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{formatMoney(next.total_cents)}</dd>
          </div>
        </dl>
      </div>
      <PrepList key={next.ref} reference={next.ref} saved={next.prep} />
      <div className="contact-buttons">
        <Link to={`/admin/bookings/${next.ref}`} className="btn btn-plain">
          Open booking
        </Link>
      </div>
    </section>
  )
}

function ThisMonth({ months }: Pick<TodayData, 'months'>) {
  const [last, now] = months.slice(-2)
  const rows = [
    ['Catering booked', formatMoney(now.catering_cents), formatMoney(last.catering_cents)],
    ['Events', now.events, last.events],
    ['Guests fed', now.guests, last.guests],
    ['Drop pre-orders', now.orders, last.orders],
  ]
  return (
    <section className="panel">
      <h2>This month</h2>
      <dl className="rows month-rows">
        {rows.map(([label, value, before]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              <small className="muted">last month {before}</small>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

type CardProps = {
  title: string
  total: number
  lines: string[]
  payment: SentPayment
  to: string
  action: string
  reference: string
  main: boolean
}

function Card({ title, total, lines, payment, to, action, reference, main }: CardProps) {
  return (
    <article className="panel board-card">
      <h4>
        {title} <span>{formatMoney(total)}</span>
      </h4>
      {lines.map((line) => (
        <p key={line} className="muted">
          {line}
        </p>
      ))}
      {payment.receipt_no && payment.amount_cents !== null && (
        <dl>
          <div>
            <dt>Amount sent</dt>
            <dd>{formatMoney(payment.amount_cents)}</dd>
          </div>
          <div>
            <dt>Receipt no.</dt>
            <dd>{payment.receipt_no}</dd>
          </div>
        </dl>
      )}
      <Link to={to} className={main ? 'btn btn-main' : 'btn btn-plain'}>
        {action}
        <span className="visually-hidden"> {reference}</span>
      </Link>
    </article>
  )
}

function Revenue({ months }: Pick<TodayData, 'months'>) {
  const rows = months.map((row) => ({ ...row, total: row.catering_cents + row.drop_cents }))
  const most = Math.max(...rows.map((row) => row.total))
  return (
    <section className="panel" aria-labelledby="revenue-title">
      <h2 id="revenue-title">Catering and weekly drop sales</h2>
      {most > 0 ? (
        <>
          <p className="revenue-key">
            <span className="sales-catering">Catering</span>
            <span className="sales-drop">Weekly drop</span>
          </p>
          <ul className="revenue">
            {rows.map((row) => (
              <li key={row.month}>
                <span>{formatMonth(row.month, 'short')}</span>
                <span className="revenue-bar" aria-hidden="true">
                  <span className="sales-catering" style={{ width: `${(row.catering_cents / most) * 100}%` }} />
                  <span className="sales-drop" style={{ width: `${(row.drop_cents / most) * 100}%` }} />
                </span>
                <strong>{formatMoney(row.total)}</strong>
                <span className="visually-hidden">
                  Catering {formatMoney(row.catering_cents)}, weekly drop {formatMoney(row.drop_cents)}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Sales show here once payments are confirmed.</p>
      )}
    </section>
  )
}

function ComingUp({ board, pickups, today }: Pick<TodayData, 'board' | 'pickups' | 'today'>) {
  const days = [
    ...board
      .filter((booking) => booking.event_date >= today)
      .map((booking) => ({
        key: booking.ref,
        date: booking.event_date,
        title: `${booking.occasion} · ${booking.guests} guests`,
        text: `${booking.name} · ${statusText[booking.status].label}`,
        to: `/admin/bookings/${booking.ref}`,
      })),
    ...pickups.map((pickup) => ({
      key: pickup.day,
      date: pickup.day,
      title: 'Weekly drop pickup',
      text: `${pickup.orders} paid orders`,
      to: `/admin/drop?week=${pickup.week_id}`,
    })),
  ]
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .slice(0, COMING_UP)

  return (
    <section className="panel" aria-labelledby="coming-title">
      <h2 id="coming-title">Coming up</h2>
      {days.length ? (
        <ol className="coming">
          {days.map((day) => (
            <li key={day.key}>
              <strong>{formatEventDate(day.date)}</strong>
              <div>
                <Link to={day.to}>{day.title}</Link>
                <p className="muted">{day.text}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p>Nothing booked yet.</p>
      )}
      <Link to="/admin/calendar" className="btn btn-plain">
        Open full calendar
      </Link>
    </section>
  )
}

export default Today
