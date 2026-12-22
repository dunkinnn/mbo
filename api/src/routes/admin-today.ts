import { Hono } from 'hono'
import { addDays, addMonths, melbourneDate } from '../../../shared/melbourne.ts'
import type { OwnerEnv } from '../lib/auth.ts'

type BoardRow = { id: number; ref: string; status: string; event_date: string }
type MonthRow = { month: string; total_cents: number; count: number; guests: number }

const MONTHS_SHOWN = 6

// Lists pickup days with their paid orders, and leaves out drafts.
const pickupDays = (db: D1Database, from: string, to: string) =>
  db
    .prepare(
      `SELECT d.value AS day, w.id AS week_id, COUNT(o.id) AS orders
       FROM drop_weeks w JOIN json_each(w.pickup_days) d
         LEFT JOIN orders o ON o.drop_week_id = w.id AND o.pickup_day = d.value AND o.status IN ('paid', 'picked_up')
       WHERE w.status <> 'draft' AND d.value BETWEEN ? AND ?
       GROUP BY w.id, d.value ORDER BY d.value`,
    )
    .bind(from, to)
    .all()

export const todayRoutes = new Hono<OwnerEnv>()

todayRoutes.get('/today', async (c) => {
  const db = c.env.DB
  const today = melbourneDate(Date.now())
  const month = today.slice(0, 7)
  const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => addMonths(month, i + 1 - MONTHS_SHOWN))
  const [first, last] = [`${months[0]}-01`, `${month}-31`]

  const [board, drops, catering, orders, pickups] = await Promise.all([
    db
      .prepare(
        `SELECT b.id, b.ref, b.status, b.occasion, b.event_date, b.serve_time, b.method, b.guests, b.total_cents,
           c.name, c.email, p.amount_cents, p.receipt_no
         FROM bookings b JOIN customers c ON c.id = b.customer_id
           LEFT JOIN payments p ON p.booking_id = b.id AND p.status = 'submitted'
         WHERE b.status IN ('requested', 'quoted', 'payment_submitted', 'booked')
         ORDER BY b.event_date, b.serve_time LIMIT 200`,
      )
      .all<BoardRow>(),
    db
      .prepare(
        `SELECT o.ref, o.pickup_day, o.total_cents, c.name, p.amount_cents, p.receipt_no
         FROM orders o JOIN customers c ON c.id = o.customer_id
           JOIN payments p ON p.order_id = o.id AND p.status = 'submitted'
         WHERE o.status = 'payment_submitted' ORDER BY o.pickup_day, o.id LIMIT 200`,
      )
      .all(),
    db
      .prepare(
        `SELECT substr(event_date, 1, 7) AS month, SUM(total_cents) AS total_cents, COUNT(*) AS count,
           SUM(guests) AS guests
         FROM bookings WHERE status IN ('booked', 'completed') AND event_date BETWEEN ? AND ? GROUP BY month`,
      )
      .bind(first, last)
      .all<MonthRow>(),
    db
      .prepare(
        `SELECT substr(pickup_day, 1, 7) AS month, SUM(total_cents) AS total_cents, COUNT(*) AS count
         FROM orders WHERE status IN ('paid', 'picked_up') AND pickup_day BETWEEN ? AND ? GROUP BY month`,
      )
      .bind(first, last)
      .all<MonthRow>(),
    pickupDays(db, today, addDays(today, 60)),
  ])

  const next = board.results.find((booking) => booking.status === 'booked' && booking.event_date >= today)
  const prep = next
    ? await db.prepare('SELECT step FROM booking_prep WHERE booking_id = ?').bind(next.id).all<{ step: string }>()
    : null

  return c.json({
    today,
    board: board.results,
    drops: drops.results,
    pickups: pickups.results,
    next: next ? { ...next, prep: prep?.results.map((row) => row.step) } : null,
    months: months.map((name) => {
      const food = catering.results.find((row) => row.month === name)
      const drop = orders.results.find((row) => row.month === name)
      return {
        month: name,
        catering_cents: food?.total_cents ?? 0,
        events: food?.count ?? 0,
        guests: food?.guests ?? 0,
        drop_cents: drop?.total_cents ?? 0,
        orders: drop?.count ?? 0,
      }
    }),
  })
})

todayRoutes.get('/calendar', async (c) => {
  const db = c.env.DB
  const month = c.req.query('month') || melbourneDate(Date.now()).slice(0, 7)
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return c.json({ error: 'Unknown month.' }, 400)
  const [from, to] = [`${month}-01`, `${month}-31`]
  const today = melbourneDate(Date.now())
  const thisMonth = today.slice(0, 7)
  const [bookings, pickups, first, planned] = await Promise.all([
    db
      .prepare(
        `SELECT ref, status, occasion, event_date, guests FROM bookings
         WHERE status NOT IN ('declined', 'cancelled') AND event_date BETWEEN ? AND ?
         ORDER BY event_date, serve_time`,
      )
      .bind(from, to)
      .all(),
    pickupDays(db, from, to),
    db
      .prepare(
        `SELECT MIN(created_at) AS started
         FROM (SELECT created_at FROM bookings UNION ALL SELECT created_at FROM orders)`,
      )
      .first<{ started: string | null }>(),
    db
      .prepare(
        `SELECT substr(event_date, 1, 7) AS month FROM bookings WHERE status NOT IN ('declined', 'cancelled')
         UNION
         SELECT substr(d.value, 1, 7) FROM drop_weeks w JOIN json_each(w.pickup_days) d WHERE w.status <> 'draft'`,
      )
      .all<{ month: string }>(),
  ])
  // The database saves times in UTC.
  const started = first?.started ? melbourneDate(Date.parse(`${first.started.replace(' ', 'T')}Z`)) : today
  const months = new Set([month, thisMonth, ...planned.results.map((row) => row.month)])
  for (let past = started.slice(0, 7); past < thisMonth; past = addMonths(past, 1)) months.add(past)
  return c.json({
    month,
    // Every month so far, and later ones only when something is planned.
    months: [...months].sort(),
    today,
    bookings: bookings.results,
    pickups: pickups.results,
  })
})
