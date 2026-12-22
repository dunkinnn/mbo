import { Link } from 'react-router'
import type { Method } from '../../../../shared/booking.ts'
import { daysBetween } from '../../../../shared/melbourne.ts'
import Icon from '../../components/Icon.tsx'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatLongDay, formatMoney, formatMonth, formatTime } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText, type BookingRow } from './bookings.ts'
import Card from './Card.tsx'
import type { PickupDay } from './drop.ts'
import PageTitle from './PageTitle.tsx'
import PrepList from './PrepList.tsx'
import Stats from './Stats.tsx'
import { card } from './styles.ts'

type SentPayment = { amount_cents: number | null; receipt_no: string | null }

type BoardBooking = BookingRow & SentPayment & { serve_time: string; method: Method; email: string | null }

type DropPayment = SentPayment & { ref: string; name: string; pickup_day: string; total_cents: number }

type Month = {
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
  next: (BoardBooking & { prep: string[] }) | null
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

function Dashboard() {
  const request = useApi<DashboardData>('/api/admin/today')
  return <AdminLayout request={request}>{request.data && <Board data={request.data} />}</AdminLayout>
}

function Board({ data }: { data: DashboardData }) {
  const { today, board, drops, pickups, next, months } = data
  const requests = board.filter((booking) => booking.status === 'requested').length

  return (
    <>
      <PageTitle
        title={greeting()}
        note={`${formatLongDay(today)} · ${requests ? `${requests} ${requests === 1 ? 'request needs' : 'requests need'} a reply` : 'No requests waiting'}`}
      />

      <ThisMonth months={months} />

      <div className="grid gap-5 desk:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <NextEvent next={next} today={today} />
        <ComingUp board={board} pickups={pickups} today={today} next={next} />
      </div>

      <section className="grid gap-3" aria-labelledby="board-title">
        <h2 id="board-title">Booking board</h2>
        <div className="grid gap-4 sm:grid-cols-2 min-[81.25rem]:grid-cols-4">
          {columns.map((status) => {
            const bookings = board.filter((booking) => booking.status === status)
            const orders = status === 'payment_submitted' ? drops : []
            const count = bookings.length + orders.length
            return (
              <section
                key={status}
                aria-label={statusText[status].label}
                className="grid min-w-0 content-start gap-2.5 rounded-2xl bg-soft p-2.5"
              >
                <h3 className="flex items-center gap-2 px-1.5 py-1">
                  <span className={`dot dot-${status}`} />
                  {statusText[status].label}
                  <span className="ml-auto text-sm font-medium text-muted">{count}</span>
                </h3>
                {bookings.map((booking) => (
                  <BoardCard
                    key={booking.ref}
                    title={`${booking.occasion} · ${booking.guests} guests`}
                    date={formatEventDate(booking.event_date)}
                    name={booking.name}
                    total={booking.total_cents}
                    payment={booking}
                    to={`/admin/bookings/${booking.ref}`}
                    action={statusText[status].action}
                    reference={booking.ref}
                    main={status === 'requested' || status === 'payment_submitted'}
                  />
                ))}
                {orders.map((order) => (
                  <BoardCard
                    key={order.ref}
                    title="Weekly drop"
                    date={`${formatEventDate(order.pickup_day)} pickup`}
                    name={order.name}
                    total={order.total_cents}
                    payment={order}
                    to={`/admin/drop/${order.ref}`}
                    action="Check payment"
                    reference={order.ref}
                    main
                  />
                ))}
                {!count && (
                  <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted">
                    Nothing here right now
                  </p>
                )}
              </section>
            )
          })}
        </div>
      </section>

      <Revenue months={months} />
    </>
  )
}

function NextEvent({ next, today }: Pick<DashboardData, 'next' | 'today'>) {
  return (
    <section className={`${card} flex flex-col`} aria-labelledby="next-title">
      <div className="grid flex-1 content-start gap-6 p-5">
        <div className="flex flex-wrap items-center gap-4">
          {next && <DateTile date={next.event_date} main />}
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-sm font-semibold text-blue">Next event{next && ` · ${inDays(today, next.event_date)}`}</p>
            <h2 id="next-title" className="text-2xl leading-tight">
              {next ? `${next.occasion}, ${next.guests} guests` : 'No booked event yet'}
            </h2>
            <p className="text-muted">
              {next
                ? `${next.name} · ${next.ref} · ${next.method === 'pickup' ? 'Pickup' : 'Delivery'} at ${formatTime(next.serve_time)}`
                : 'Your next event shows here once its deposit is confirmed.'}
            </p>
          </div>
          <p className="grid">
            <span className="text-sm text-muted">Total</span>
            <strong className="text-2xl leading-tight font-semibold tabular-nums">
              {formatMoney(next?.total_cents ?? 0)}
            </strong>
          </p>
        </div>
        <PrepList key={next?.ref} reference={next?.ref} saved={next?.prep ?? []} />
      </div>
      <div className="flex flex-wrap gap-2.5 border-t border-line px-5 py-4">
        {next?.email && (
          <a
            href={`mailto:${next.email}?subject=${encodeURIComponent(`Your booking (${next.ref})`)}`}
            className="btn btn-dark gap-2"
          >
            <Icon name="mail" size={18} />
            Email customer
          </a>
        )}
        <Link to={next ? `/admin/bookings/${next.ref}` : '/admin/bookings'} className="btn btn-plain">
          {next ? 'Open booking' : 'See all bookings'}
        </Link>
      </div>
    </section>
  )
}

function Change({ now, before }: { now: number; before: number }) {
  const percent = before ? Math.round(((now - before) / before) * 100) : 0
  if (!percent) return null
  return (
    <span className={`ml-1.5 text-sm font-medium ${percent > 0 ? 'text-good' : 'text-error'}`}>
      <span aria-hidden="true">{percent > 0 ? '▲' : '▼'}</span>
      <span className="visually-hidden">{percent > 0 ? 'up' : 'down'}</span> {Math.abs(percent)}%
      <span className="visually-hidden"> from last month</span>
    </span>
  )
}

function ThisMonth({ months }: Pick<DashboardData, 'months'>) {
  const [last, now] = months.slice(-2)
  return (
    <Stats
      label="This month"
      stats={[
        {
          label: 'Catering this month',
          value: (
            <>
              {formatMoney(now.catering_cents)}
              <Change now={now.catering_cents} before={last.catering_cents} />
            </>
          ),
        },
        { label: 'Events', value: now.events },
        { label: 'Guests fed', value: now.guests },
        {
          label: 'Drop pre-orders',
          value: (
            <>
              {now.orders}
              <Change now={now.orders} before={last.orders} />
            </>
          ),
        },
      ]}
    />
  )
}

function DateTile({ date, main }: { date: string; main: boolean }) {
  const [weekday, number, month] = formatEventDate(date).replace(',', '').split(' ')
  return (
    <span
      className={`grid w-14 flex-none rounded-xl py-1.5 text-center leading-tight ${main ? 'bg-blue text-white' : 'bg-soft'}`}
    >
      <small className="text-xs">{weekday}</small> <strong className="text-lg leading-tight">{number}</strong>{' '}
      <small className="text-xs">{month}</small>
    </span>
  )
}

type CardProps = {
  title: string
  date: string
  name: string
  total: number
  payment: SentPayment
  to: string
  action: string
  reference: string
  main: boolean
}

function BoardCard({ title, date, name, total, payment, to, action, reference, main }: CardProps) {
  return (
    <article className={`${card} grid gap-3 p-4`}>
      <div>
        <h4 className="flex justify-between gap-3 font-semibold">
          {title} <span className="tabular-nums">{formatMoney(total)}</span>
        </h4>
        <p className="text-sm text-muted">{date}</p>
        <p className="text-sm text-muted">
          {name} · {reference}
        </p>
      </div>
      {payment.receipt_no && payment.amount_cents !== null && (
        <dl className="grid gap-0.5 rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
          <div className="flex justify-between gap-2">
            <dt>Amount sent</dt>
            <dd className="font-bold">{formatMoney(payment.amount_cents)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Receipt no.</dt>
            <dd className="font-bold wrap-anywhere">{payment.receipt_no}</dd>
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
  const rows = months.map((row) => {
    const total = row.catering_cents + row.drop_cents
    return { month: row.month, total, share: total ? Math.round((row.catering_cents / total) * 100) : 0 }
  })
  const sold = rows.filter((row) => row.total)
  const [first, last] = [sold[0], sold[sold.length - 1]]
  const summary = () => {
    if (!first) return 'No sales yet. Confirmed payments show here.'
    if (first === last) return `${last.share}% in ${monthName(last.month)}.`
    return `From ${first.share}% in ${monthName(first.month)} to ${last.share}% in ${monthName(last.month)}.`
  }

  return (
    <Card
      title="Catering share of revenue"
      note={summary()}
      side={
        <p className="flex flex-wrap gap-x-4 text-sm">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-blue" />
            Catering
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-[var(--drop-bar)]" />
            Weekly drop
          </span>
        </p>
      }
    >
      <ul className="grid gap-2.5">
        {rows.map(({ month, total, share }) => (
          <li key={month} className="grid grid-cols-[36px_1fr_68px] items-center gap-3">
            <span className="text-sm text-muted">{formatMonth(month, 'short')}</span>
            {total ? (
              <span className="relative flex h-7 items-center overflow-hidden rounded-lg bg-[var(--drop-bar)]">
                <span className="self-stretch bg-blue" style={{ width: `${share}%` }} />
                <b className={`absolute text-[13px] ${share < 15 ? 'right-2.5 text-ink' : 'left-2.5 text-white'}`}>
                  <span className="visually-hidden">Catering </span>
                  {share}%
                </b>
              </span>
            ) : (
              <span className="h-7 rounded-lg bg-cream" />
            )}
            <strong className="text-right tabular-nums">{formatMoney(total)}</strong>
          </li>
        ))}
      </ul>
    </Card>
  )
}

function ComingUp({ board, pickups, today, next }: Omit<DashboardData, 'drops' | 'months'>) {
  const days = [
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
      isNext: false,
    })),
  ]
    .toSorted((a, b) => a.date.localeCompare(b.date))
    .slice(0, COMING_UP)

  return (
    <Card
      title="Coming up"
      side={
        <Link to="/admin/calendar" className="inline-flex min-h-11 items-center text-sm font-semibold">
          Calendar
        </Link>
      }
    >
      {days.length ? (
        <ol className="grid gap-1">
          {days.map((day) => (
            <li key={day.key}>
              <Link
                to={day.to}
                className="-mx-2 flex items-center gap-3.5 rounded-xl p-2 text-ink no-underline hover:bg-cream hover:text-ink"
              >
                <DateTile date={day.date} main={day.isNext} />
                <span className="grid min-w-0">
                  <span className="font-semibold wrap-anywhere">{day.title}</span>
                  <span className="text-sm text-muted">{day.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl bg-cream px-4 py-10 text-center text-muted">Nothing booked yet</p>
      )}
    </Card>
  )
}

export default Dashboard
