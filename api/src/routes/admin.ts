import { Hono, type Context } from 'hono'
import { bookingMoves, canMoveBooking, type BookingStatus } from '../../../shared/status.ts'
import { checkOrigin, endSession, requireOwner, startSession, type OwnerEnv } from '../lib/auth.ts'
import { isIdList, isObject, readText } from '../lib/input.ts'
import { isOverLimit, visitorKey } from '../lib/limit-tries.ts'
import { moveBooking } from '../lib/move-booking.ts'
import { checkPassword, hashPassword } from '../lib/password.ts'
import { getSettings } from '../lib/records.ts'

type BookingRow = {
  id: number
  ref: string
  status: BookingStatus
  guests: number
}

const CHANGED = 'This booking was already changed. Refresh the page to see it.'

export const adminRoutes = new Hono<OwnerEnv>()

adminRoutes.use(checkOrigin)

adminRoutes.post('/login', async (c) => {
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

adminRoutes.get('/bookings', async (c) => {
  const db = c.env.DB
  const status = c.req.query('status') ?? ''
  if (status && !(status in bookingMoves)) return c.json({ error: 'Unknown status.' }, 400)
  const search = `%${(c.req.query('q') ?? '').trim().replace(/[\\%_]/g, '\\$&')}%`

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

  const [settings, dishes, payments] = await Promise.all([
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
  ])
  return c.json({
    ...booking,
    dishes: dishes.results,
    payments: payments.results,
    payid: settings.payid,
    payid_name: settings.payid_name,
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
  const moved = await moveBooking(db, booking, 'quoted', 'menu confirmed, waiting for payment', [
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

// Declining and cancelling both close the booking and keep the reason.
const closeWith = (to: 'declined' | 'cancelled') => async (c: Context<OwnerEnv>) => {
  const db = c.env.DB
  const booking = await findBooking(c)
  if (!booking) return c.json({ error: 'There is no booking with that number.' }, 404)
  if (!canMoveBooking(booking.status, to)) return c.json({ error: CHANGED }, 409)

  const body: unknown = await c.req.json().catch(() => null)
  const reason = isObject(body) && readText(body, 'reason')
  if (!reason) return c.json({ error: 'Enter a reason for the customer.' }, 400)

  const moved = await moveBooking(db, booking, to, to, [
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
  const moved = await moveBooking(c.env.DB, booking, 'completed', 'event completed')
  return moved ? c.json({ status: 'completed' }) : c.json({ error: CHANGED }, 409)
})

type PaymentRow = { booking_id: number; ref: string; booking_status: BookingStatus; status: string }

// Weekly drop payments get their own owner page later, so only bookings are found here.
const findPayment = (c: Context<OwnerEnv>) =>
  c.env.DB.prepare(
    `SELECT p.booking_id, p.status, b.ref, b.status AS booking_status
     FROM payments p JOIN bookings b ON b.id = p.booking_id WHERE p.id = ?`,
  )
    .bind(c.req.param('id'))
    .first<PaymentRow>()

const checkPayment = (result: 'confirmed' | 'rejected') => async (c: Context<OwnerEnv>) => {
  const db = c.env.DB
  const payment = await findPayment(c)
  if (!payment) return c.json({ error: 'There is no payment like that.' }, 404)

  const to = result === 'confirmed' ? 'booked' : 'quoted'
  const booking = { id: payment.booking_id, ref: payment.ref, status: payment.booking_status }
  if (payment.status !== 'submitted' || booking.status !== 'payment_submitted')
    return c.json({ error: CHANGED }, 409)

  const body: unknown = await c.req.json().catch(() => null)
  const reason = result === 'rejected' ? isObject(body) && readText(body, 'reason') : null
  if (result === 'rejected' && !reason) return c.json({ error: 'Enter what does not match.' }, 400)

  try {
    const alert = result === 'confirmed' ? 'paid and booked' : 'payment does not match'
    const moved = await moveBooking(db, booking, to, alert, [
      db
        .prepare(
          `UPDATE payments SET status = ?, reject_reason = ?, checked_by = ?, checked_at = CURRENT_TIMESTAMP
           WHERE id = ? AND status = 'submitted'`,
        )
        .bind(result, reason || null, c.get('ownerId'), c.req.param('id')),
    ])
    return moved ? c.json({ status: to }) : c.json({ error: CHANGED }, 409)
  } catch (error) {
    if (!String(error).includes('UNIQUE constraint failed')) throw error
    return c.json({ error: 'That receipt number is already confirmed on another payment.' }, 409)
  }
}

adminRoutes.get('/payments/:id/screenshot', async (c) => {
  const payment = await c.env.DB.prepare('SELECT screenshot_url FROM payments WHERE id = ?')
    .bind(c.req.param('id'))
    .first<{ screenshot_url: string | null }>()
  const file = payment?.screenshot_url && (await c.env.FILES.get(payment.screenshot_url))
  if (!file) return c.json({ error: 'There is no screenshot for this payment.' }, 404)
  return c.body(file.body, 200, {
    'Content-Type': file.httpMetadata?.contentType ?? 'application/octet-stream',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  })
})

adminRoutes.post('/payments/:id/confirm', checkPayment('confirmed'))
adminRoutes.post('/payments/:id/reject', checkPayment('rejected'))
