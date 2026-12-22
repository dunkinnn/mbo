import { Hono, type Context } from 'hono'
import { prepSteps } from '../../../shared/owner.ts'
import { bookingMoves, canMoveBooking, type BookingStatus } from '../../../shared/status.ts'
import { checkOrigin, endSession, requireOwner, startSession, type OwnerEnv } from '../lib/auth.ts'
import { createBooking } from '../lib/create-booking.ts'
import { isIdList, isObject, likeText, readText } from '../lib/input.ts'
import { isOverLimit, limitText, visitorKey } from '../lib/limit-tries.ts'
import { moveStatus } from '../lib/move-status.ts'
import { checkPassword, hashPassword } from '../lib/password.ts'
import { getSettings } from '../lib/records.ts'
import { customerRoutes } from './admin-customers.ts'
import { dishRoutes } from './admin-dishes.ts'
import { menuRoutes } from './admin-menu.ts'
import { notificationRoutes } from './admin-notifications.ts'
import { adminOrderRoutes } from './admin-orders.ts'
import { paymentRoutes } from './admin-payments.ts'
import { settingsRoutes } from './admin-settings.ts'
import { todayRoutes } from './admin-today.ts'
import { uploadPhoto, weekRoutes } from './admin-weeks.ts'

type BookingRow = {
  id: number
  ref: string
  status: BookingStatus
  guests: number
}

const CHANGED = 'This booking was already changed. Refresh the page to see it.'

export const adminRoutes = new Hono<OwnerEnv>()

adminRoutes.use(checkOrigin)

adminRoutes.post('/login', limitText, async (c) => {
  const db = c.env.DB
  const key = visitorKey(c, 'login')
  if (await isOverLimit(db, key, 5, 15 * 60))
    return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429)

  const body: unknown = await c.req.json().catch(() => null)
  const email = isObject(body) && readText(body, 'email')
  const password = isObject(body) && body.password
  if (!email || typeof password !== 'string' || !password || password.length > 200)
    return c.json({ error: 'Enter your email and password.' }, 400)

  const owner = await db
    .prepare('SELECT id, password_hash FROM owner_users WHERE email = ?')
    .bind(email.toLowerCase())
    .first<{ id: number; password_hash: string }>()
  // An unknown email does the same work, so the time taken does not reveal it.
  const correct = owner ? await checkPassword(password, owner.password_hash) : !(await hashPassword(password))
  if (!owner || !correct) return c.json({ error: 'That email or password is not right.' }, 401)

  await db.prepare('DELETE FROM attempts WHERE key = ?').bind(key).run()
  await startSession(c, owner.id)
  return c.json({ ok: true })
})

adminRoutes.post('/logout', async (c) => {
  await endSession(c)
  return c.json({ ok: true })
})

adminRoutes.use(requireOwner)

adminRoutes.route('/payments', paymentRoutes)
adminRoutes.route('/orders', adminOrderRoutes)
adminRoutes.route('/drop-weeks', weekRoutes)
adminRoutes.route('/photos', uploadPhoto)
adminRoutes.route('/notifications', notificationRoutes)
adminRoutes.route('/customers', customerRoutes)
adminRoutes.route('/menu', menuRoutes)
adminRoutes.route('/dishes', dishRoutes)
adminRoutes.route('/settings', settingsRoutes)
adminRoutes.route('/', todayRoutes)

// The numbers next to the menu links.
adminRoutes.get('/counts', async (c) =>
  c.json(
    await c.env.DB.prepare(
      `SELECT
         (SELECT COUNT(*) FROM bookings WHERE status IN ('requested', 'payment_submitted')) AS bookings,
         (SELECT COUNT(*) FROM orders WHERE status = 'payment_submitted') AS orders,
         (SELECT COUNT(*) FROM notifications WHERE read_at IS NULL) AS notifications`,
    ).first(),
  ),
)

adminRoutes.get('/bookings', async (c) => {
  const db = c.env.DB
  const status = c.req.query('status') ?? ''
  if (status && !(status in bookingMoves)) return c.json({ error: 'Unknown status.' }, 400)
  const search = likeText(c.req.query('q') ?? '')

  const [bookings, counts] = await Promise.all([
    db
      .prepare(
        `SELECT b.ref, b.status, b.occasion, b.event_date, b.guests, b.total_cents, c.name
         FROM bookings b JOIN customers c ON c.id = b.customer_id
         WHERE (?1 = '' OR b.status = ?1) AND (b.ref LIKE ?2 ESCAPE '\\' OR c.name LIKE ?2 ESCAPE '\\')
         ORDER BY b.id DESC LIMIT 200`,
      )
      .bind(status, search)
      .all(),
    db
      .prepare('SELECT status, COUNT(*) AS count FROM bookings GROUP BY status')
      .all<{ status: BookingStatus; count: number }>(),
  ])
  return c.json({
    bookings: bookings.results,
    counts: Object.fromEntries(counts.results.map((row) => [row.status, row.count])),
  })
})

// Adds a booking the owner took by phone or message.
adminRoutes.post('/bookings', async (c) => {
  const saved = await createBooking(c.env.DB, await c.req.json().catch(() => null), 'owner')
  return 'error' in saved ? c.json(saved, 400) : c.json(saved, 201)
})

adminRoutes.get('/bookings/:ref', async (c) => {
  const db = c.env.DB
  const booking = await db
    .prepare(
      `SELECT b.id, b.ref, b.status, b.guests, b.occasion, b.event_date, b.serve_time, b.method, b.address,
         b.dietary_notes, b.price_per_head_cents, b.total_cents, b.deposit_cents, b.owner_note,
         strftime('%Y-%m-%dT%H:%M:%SZ', b.created_at) AS created_at,
         t.mains_allowed, t.sides_allowed,
         c.name, c.phone, c.email, c.instagram, c.suburb,
         (SELECT COUNT(*) FROM bookings x WHERE x.customer_id = c.id AND x.id <> b.id) AS other_bookings
       FROM bookings b
         JOIN customers c ON c.id = b.customer_id
         JOIN catering_tiers t ON t.id = b.tier_id
       WHERE b.ref = ?`,
    )
    .bind(c.req.param('ref'))
    .first<{ id: number }>()
  if (!booking) return c.json({ error: 'There is no booking with that number.' }, 404)

  const [settings, dishes, payments, prep] = await Promise.all([
    getSettings(db),
    db
      .prepare(
        `SELECT d.id, d.kind, b.dish_name AS name FROM booking_dishes b JOIN catering_dishes d ON d.id = b.dish_id
         WHERE b.booking_id = ? ORDER BY d.kind, d.sort_order`,
      )
      .bind(booking.id)
      .all(),
    db
      .prepare(
        `SELECT id, kind, amount_cents, receipt_no, status, reject_reason,
           screenshot_url IS NOT NULL AS has_screenshot,
           strftime('%Y-%m-%dT%H:%M:%SZ', created_at) AS created_at
         FROM payments WHERE booking_id = ? ORDER BY id DESC`,
      )
      .bind(booking.id)
      .all(),
    db.prepare('SELECT step FROM booking_prep WHERE booking_id = ?').bind(booking.id).all<{ step: string }>(),
  ])
  return c.json({
    ...booking,
    dishes: dishes.results,
    payments: payments.results,
    payid: settings.payid,
    payid_name: settings.payid_name,
    pickup_address: settings.pickup_address,
    prep: prep.results.map((row) => row.step),
  })
})

const findBooking = (c: Context<OwnerEnv>) =>
  c.env.DB.prepare('SELECT id, ref, status, guests FROM bookings WHERE ref = ?')
    .bind(c.req.param('ref'))
    .first<BookingRow>()

adminRoutes.post('/bookings/:ref/quote', async (c) => {
  const db = c.env.DB
  const booking = await findBooking(c)
  if (!booking) return c.json({ error: 'There is no booking with that number.' }, 404)
  // A payment that does not match also moves to quoted, but only through the payment route.
  if (booking.status !== 'requested')
    return c.json({ error: CHANGED }, 409)

  const body: unknown = await c.req.json().catch(() => null)
  if (!isObject(body) || !isIdList(body.dishes)) return c.json({ error: 'Pick the dishes for this booking.' }, 400)
  const { dishes: dishIds, price_per_head_cents: price, deposit_cents: deposit } = body
  if (typeof price !== 'number' || !Number.isInteger(price) || price < 1 || price > 100_000)
    return c.json({ error: 'Enter a price per head.' }, 400)
  const total = price * booking.guests
  if (typeof deposit !== 'number' || !Number.isInteger(deposit) || deposit < 1 || deposit > total)
    return c.json({ error: 'Enter a deposit that is not more than the total.' }, 400)

  // A dish the customer already picked stays valid after it leaves the menu.
  const { results: allowed } = await db
    .prepare(
      `SELECT id, kind, name FROM catering_dishes
       WHERE active = 1 OR id IN (SELECT dish_id FROM booking_dishes WHERE booking_id = ?)`,
    )
    .bind(booking.id)
    .all<{ id: number; kind: string; name: string }>()
  const picked = allowed.filter((dish) => dishIds.includes(dish.id))
  if (picked.length !== dishIds.length) return c.json({ error: 'One of those dishes is not on the menu.' }, 400)
  if (!['main', 'side'].every((kind) => picked.some((dish) => dish.kind === kind)))
    return c.json({ error: 'Pick at least 1 main and 1 side.' }, 400)

  const { id, status } = booking
  const moved = await moveStatus(db, 'booking', booking, 'quoted', 'menu confirmed, waiting for payment', [
    db
      .prepare(
        `DELETE FROM booking_dishes
         WHERE booking_id = ?1 AND EXISTS (SELECT 1 FROM bookings WHERE id = ?1 AND status = ?2)`,
      )
      .bind(id, status),
    ...picked.map((dish) =>
      db
        .prepare(
          `INSERT INTO booking_dishes (booking_id, dish_id, dish_name)
           SELECT id, ?, ? FROM bookings WHERE id = ? AND status = ?`,
        )
        .bind(dish.id, dish.name, id, status),
    ),
    db
      .prepare(
        `UPDATE bookings SET price_per_head_cents = ?, total_cents = ?, deposit_cents = ?
         WHERE id = ? AND status = ?`,
      )
      .bind(price, total, deposit, id, status),
  ])
  return moved ? c.json({ status: 'quoted' }) : c.json({ error: CHANGED }, 409)
})

// Ticks one prep job on or off.
adminRoutes.post('/bookings/:ref/prep', async (c) => {
  const booking = await findBooking(c)
  if (!booking) return c.json({ error: 'There is no booking with that number.' }, 404)
  if (booking.status !== 'booked') return c.json({ error: CHANGED }, 409)
  const body: unknown = await c.req.json().catch(() => null)
  const step = isObject(body) && prepSteps.find(({ id }) => id === body.step)
  if (!step || typeof body.done !== 'boolean') return c.json({ error: 'Choose a prep job.' }, 400)
  await c.env.DB.prepare(
    body.done
      ? 'INSERT OR IGNORE INTO booking_prep (booking_id, step) VALUES (?, ?)'
      : 'DELETE FROM booking_prep WHERE booking_id = ? AND step = ?',
  )
    .bind(booking.id, step.id)
    .run()
  return c.json({ ok: true })
})

// Declining and cancelling both close the booking and keep the reason.
const closeWith = (to: 'declined' | 'cancelled') => async (c: Context<OwnerEnv>) => {
  const db = c.env.DB
  const booking = await findBooking(c)
  if (!booking) return c.json({ error: 'There is no booking with that number.' }, 404)
  if (!canMoveBooking(booking.status, to)) return c.json({ error: CHANGED }, 409)

  const body: unknown = await c.req.json().catch(() => null)
  const reason = isObject(body) && readText(body, 'reason')
  if (!reason) return c.json({ error: 'Enter a reason for the customer.' }, 400)

  const moved = await moveStatus(db, 'booking', booking, to, to, [
    db
      .prepare('UPDATE bookings SET owner_note = ? WHERE id = ? AND status = ?')
      .bind(reason, booking.id, booking.status),
  ])
  return moved ? c.json({ status: to }) : c.json({ error: CHANGED }, 409)
}

adminRoutes.post('/bookings/:ref/decline', closeWith('declined'))
adminRoutes.post('/bookings/:ref/cancel', closeWith('cancelled'))

adminRoutes.post('/bookings/:ref/complete', async (c) => {
  const booking = await findBooking(c)
  if (!booking) return c.json({ error: 'There is no booking with that number.' }, 404)
  if (!canMoveBooking(booking.status, 'completed')) return c.json({ error: CHANGED }, 409)
  const moved = await moveStatus(c.env.DB, 'booking', booking, 'completed', 'event completed')
  return moved ? c.json({ status: 'completed' }) : c.json({ error: CHANGED }, 409)
})
