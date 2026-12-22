import { Link } from 'react-router'
import type { Method } from '../../../../shared/booking.ts'
import { daysBetween } from '../../../../shared/melbourne.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatLongDay, formatMoney, formatMonth, formatTime } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import type { PickupDay } from './drop.ts'
import PrepList from './PrepList.tsx'
import { sampleComing, sampleMonths, sampleNext } from './sample-dashboard.ts'

type SentPayment = { amount_cents: number | null; receipt_no: string | null }

type BoardBooking = BookingRow & SentPayment & { serve_time: string; method: Method; email: string | null }

export type NextBooking = Omit<BoardBooking, 'id' | 'status' | keyof SentPayment> & { prep: string[] }

export type ComingDay = { key: string; date: string; title: string; text: string; to?: string; isNext?: boolean }

type DropPayment = SentPayment & { ref: string; name: string; pickup_day: string; total_cents: number }

export type Month = {
  month: string
  catering_cents: number
  events: number
  guests: number
  drop_cents: number
  orders: number
}

type DashboardData = {
  today: string
  board: BoardBooking[]
  drops: DropPayment[]
  pickups: PickupDay[]
  next: NextBooking | null
  months: Month[]
}

const columns = ['requested', 'quoted', 'payment_submitted', 'booked'] as const

const COMING_UP = 4

const greeting = () => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning, chef'
  return hour < 18 ? 'Good afternoon, chef' : 'Good evening, chef'
}

const monthName = (month: string) => formatMonth(month).split(' ')[0]

const inDays = (today: string, date: string) => {
  const days = daysBetween(today, date)
  if (days === 0) return 'today'
  return days === 1 ? 'tomorrow' : `in ${days} days`
}

// Marks a card that shows sample figures.
const SampleBadge = () => <span className="badge">Sample</span>

const SampleNote = () => <p className="muted sample-note">Sample figures until real bookings come in.</p>

function Dashboard() {
  const request = useApi<DashboardData>('/api/admin/today')
  return <AdminLayout request={request}>{request.data && <Board data={request.data} />}</AdminLayout>
}

function Board({ data }: { data: DashboardData }) {
  const { today, board, drops, pickups, next, months } = data
  const requests = board.filter((booking) => booking.status === 'requested').length

  return (
    <>
      <div className="admin-title">
        <div>
          <p className="muted">Dashboard · {formatLongDay(today)}</p>
          <h1>{greeting()}</h1>
        </div>
        <p className="muted">
          {requests ? `${requests} ${requests === 1 ? 'request needs' : 'requests need'} a reply` : 'No requests waiting'}
          {next && ` · next event ${inDays(today, next.event_date)}`}
        </p>
      </div>

      <div className="booking-columns dashboard-row">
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

      <div className="booking-columns dashboard-row">
        <Revenue months={months} />
        <ComingUp board={board} pickups={pickups} today={today} next={next} />
      </div>
    </>
  )
}

function NextEvent({ next: booked, today }: Pick<DashboardData, 'next' | 'today'>) {
  const next = booked ?? sampleNext(today)
  return (
    <section className="panel" aria-labelledby="next-title">
      <div className="admin-title">
        <div>
          <span className="badge badge-quoted">Next up · {inDays(today, next.event_date)}</span>{' '}
          {!booked && <SampleBadge />}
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
      <PrepList key={next.ref} reference={next.ref} saved={next.prep} disabled={!booked} />
      {booked ? (
        <div className="contact-buttons">
          {booked.email && (
            <a
              href={`mailto:${booked.email}?subject=${encodeURIComponent(`Your booking (${booked.ref})`)}`}
              className="btn btn-main"
            >
              Email customer
            </a>
          )}
          <Link to={`/admin/bookings/${booked.ref}`} className="btn btn-plain">
            Open booking
          </Link>
        </div>
      ) : (
        <>
          <div className="contact-buttons">
            <button type="button" className="btn btn-main" disabled>
              Email customer
            </button>
            <button type="button" className="btn btn-plain" disabled>
              Open booking
            </button>
          </div>
          <p className="muted sample-note">Sample only. Your next event shows here once its deposit is confirmed.</p>
        </>
      )}
    </section>
  )
}

// Swaps in sample months only while nothing at all has been sold.
const monthsToShow = (months: Month[]) => {
  const sample = months.every((row) => !row.catering_cents && !row.drop_cents)
  return { sample, shown: sample ? sampleMonths(months[months.length - 1].month) : months }
}

function Change({ now, before }: { now: number; before: number }) {
  const percent = before ? Math.round(((now - before) / before) * 100) : 0
  if (!percent) return null
  return (
    <small className={percent > 0 ? 'change-up' : 'change-down'}>
      <span aria-hidden="true">{percent > 0 ? '▲' : '▼'}</span>
      <span className="visually-hidden">{percent > 0 ? 'up' : 'down'}</span> {Math.abs(percent)}%
      <span className="visually-hidden"> from last month</span>
    </small>
  )
}

function ThisMonth({ months }: Pick<DashboardData, 'months'>) {
  const { sample, shown } = monthsToShow(months)
  const [last, now] = shown.slice(-2)
  return (
    <section className="panel">
      <h2>This month {sample && <SampleBadge />}</h2>
      <dl className="rows month-rows">
        <div>
          <dt>Catering booked</dt>
          <dd>
            {formatMoney(now.catering_cents)} <Change now={now.catering_cents} before={last.catering_cents} />
          </dd>
        </div>
        <div>
          <dt>Events</dt>
          <dd>{now.events}</dd>
        </div>
        <div>
          <dt>Guests fed</dt>
          <dd>{now.guests}</dd>
        </div>
        <div>
          <dt>Drop pre-orders</dt>
          <dd>
            {now.orders} <Change now={now.orders} before={last.orders} />
          </dd>
        </div>
      </dl>
      {sample && <SampleNote />}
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

function Revenue({ months }: Pick<DashboardData, 'months'>) {
  const { sample, shown } = monthsToShow(months)
  const rows = shown.map((row) => {
    const total = row.catering_cents + row.drop_cents
    return { month: row.month, total, share: total ? Math.round((row.catering_cents / total) * 100) : 0 }
  })
  const sold = rows.filter((row) => row.total)
  const [first, last] = [sold[0], sold[sold.length - 1]]

  return (
    <section className="panel" aria-labelledby="revenue-title">
      <div className="revenue-title">
        <div>
          <h2 id="revenue-title">Catering share of revenue {sample && <SampleBadge />}</h2>
          <p className="muted">
            {first === last
              ? `${last.share}% in ${monthName(last.month)}.`
              : `From ${first.share}% in ${monthName(first.month)} to ${last.share}% in ${monthName(last.month)}.`}
          </p>
        </div>
        <p className="revenue-key">
          <span className="sales-catering">Catering</span>
          <span className="sales-drop">Weekly drop</span>
        </p>
      </div>
      <ul className="revenue">
        {rows.map(({ month, total, share }) => (
          <li key={month}>
            <span>{formatMonth(month, 'short')}</span>
            {total ? (
              <span className="revenue-bar">
                <span style={{ width: `${share}%` }} />
                <b className={share < 15 ? 'outside' : undefined}>
                  <span className="visually-hidden">Catering </span>
                  {share}%
                </b>
              </span>
            ) : (
              <span className="revenue-bar no-sales" />
            )}
            <strong>{formatMoney(total)}</strong>
          </li>
        ))}
      </ul>
      {sample && <SampleNote />}
    </section>
  )
}

function ComingUp({ board, pickups, today, next }: Omit<DashboardData, 'drops' | 'months'>) {
  const real: ComingDay[] = [
    ...board
      .filter((booking) => booking.event_date >= today)
      .map((booking) => ({
        key: booking.ref,
        date: booking.event_date,
        title: `${booking.occasion} · ${booking.guests} guests`,
        text: `${booking.name} · ${statusText[booking.status].label}`,
        to: `/admin/bookings/${booking.ref}`,
        isNext: booking.ref === next?.ref,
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
  const sample = !real.length
  const days = sample ? sampleComing(today) : real

  return (
    <section className="panel" aria-labelledby="coming-title">
      <h2 id="coming-title">Coming up {sample && <SampleBadge />}</h2>
      <ol className="coming">
        {days.map((day) => {
          const [weekday, number, month] = formatEventDate(day.date).replace(',', '').split(' ')
          return (
            <li key={day.key}>
              <span className={day.isNext ? 'date-tile next' : 'date-tile'}>
                <small>{weekday}</small> <strong>{number}</strong> <small>{month}</small>
              </span>
              <div>
                {day.to ? <Link to={day.to}>{day.title}</Link> : <strong>{day.title}</strong>}
                <p className="muted">{day.text}</p>
              </div>
            </li>
          )
        })}
      </ol>
      {sample && <SampleNote />}
      <Link to="/admin/calendar" className="calendar-link">
        Open full calendar
      </Link>
    </section>
  )
}

export default Dashboard
