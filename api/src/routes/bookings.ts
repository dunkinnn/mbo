import { Hono } from 'hono'
import {
  MAX_GUESTS,
  cleanPhone,
  earliestEventDate,
  isEmail,
  methods,
  occasions,
  type Method,
  type Occasion,
} from '../../../shared/booking.ts'
import { isRealDate } from '../../../shared/melbourne.ts'
import { canMoveBooking, type BookingStatus } from '../../../shared/status.ts'
import { isIdList, isObject, readText } from '../lib/input.ts'
import { limitTries } from '../lib/limit-tries.ts'
import { getWaitingReceipt, submitPayment } from '../lib/payments.ts'
import { createRef, getSettings, saveCustomer } from '../lib/records.ts'
import { limitUpload } from '../lib/images.ts'

type Tier = { id: number; price_per_head_cents: number; mains_allowed: number; sides_allowed: number }

type Dish = { id: number; kind: 'main' | 'side'; name: string }

type BookingRow = {
  id: number
  status: BookingStatus
  guests: number
  occasion: string
  event_date: string
  method: Method
  price_per_head_cents: number
  total_cents: number
  deposit_cents: number
  owner_note: string | null
  reject_reason: string | null
}

// Returns the checked booking, or the message to show when something is wrong.
const parseBooking = (body: unknown) => {
  if (!isObject(body)) return 'The booking could not be read.'

  const { guests, occasion, event_date, serve_time, method, mains, sides } = body
  if (typeof guests !== 'number' || !Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS)
    return `Choose up to ${MAX_GUESTS} guests.`
  if (!isIdList(mains) || !isIdList(sides) || !mains.length || !sides.length)
    return 'Pick at least 1 main and 1 side.'
  if (!occasions.includes(occasion as Occasion)) return 'Choose an occasion.'
  if (!isRealDate(event_date)) return 'Choose the date of your event.'
  if (typeof serve_time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(serve_time))
    return 'Choose a serving time.'
  if (!methods.includes(method as Method)) return 'Choose pickup or delivery.'

  const name = readText(body, 'name')
  const phone = cleanPhone(readText(body, 'phone') ?? '')
  const email = readText(body, 'email')
  const instagram = readText(body, 'instagram')
  const suburb = readText(body, 'suburb')
  const address = readText(body, 'address')
  const dietaryNotes = readText(body, 'dietary_notes')
  if (!name) return 'Enter your name.'
  if (!phone) return 'Enter an Australian mobile number.'
  if (!email || !isEmail(email)) return 'Enter an email like name@example.com.'
  if (method === 'delivery' && !address) return 'Enter the delivery address.'
  if (instagram === null || suburb === null || address === null || dietaryNotes === null)
    return 'One of your answers is too long.'

  return {
    guests,
    mains,
    sides,
    occasion: occasion as Occasion,
    eventDate: event_date,
    serveTime: serve_time,
    method: method as Method,
    name,
    phone,
    email,
    instagram: instagram.replace(/^@/, '') || null,
    suburb: suburb || null,
    address: method === 'delivery' ? address : null,
    dietaryNotes: dietaryNotes || null,
  }
}

// Refs are easy to guess, so the mobile number must match as well.
const findBooking = (db: D1Database, ref: string, body: unknown) => {
  const phone = isObject(body) && typeof body.phone === 'string' && cleanPhone(body.phone)
  if (!phone) return null
  return db
    .prepare(
      `SELECT b.id, b.status, b.guests, b.occasion, b.event_date, b.method,
         b.price_per_head_cents, b.total_cents, b.deposit_cents, b.owner_note,
         (SELECT p.reject_reason FROM payments p WHERE p.booking_id = b.id ORDER BY p.id DESC LIMIT 1) AS reject_reason
       FROM bookings b JOIN customers c ON c.id = b.customer_id
       WHERE b.ref = ? AND c.phone = ?`,
    )
    .bind(ref, phone)
    .first<BookingRow>()
}

const NOT_FOUND = 'We could not find a booking with that reference and mobile number.'

export const bookingRoutes = new Hono<{ Bindings: Env }>()

bookingRoutes.post('/', async (c) => {
  const input = parseBooking(await c.req.json().catch(() => null))
  if (typeof input === 'string') return c.json({ error: input }, 400)

  const db = c.env.DB
  const [settings, tier, dishes] = await Promise.all([
    getSettings(db),
    db
      .prepare(
        `SELECT id, price_per_head_cents, mains_allowed, sides_allowed FROM catering_tiers
         WHERE active = 1 AND min_guests <= ? ORDER BY min_guests DESC LIMIT 1`,
      )
      .bind(input.guests)
      .first<Tier>(),
    db.prepare('SELECT id, kind, name FROM catering_dishes WHERE active = 1').all<Dish>(),
  ])

  if (!tier) return c.json({ error: 'That guest count is too small for catering.' }, 400)
  const earliest = earliestEventDate(settings.lead_time_days)
  if (input.eventDate < earliest)
    return c.json({ error: 'That date is too soon. Choose a later one.' }, 400)
  if (input.mains.length > tier.mains_allowed || input.sides.length > tier.sides_allowed)
    return c.json({ error: 'You picked too many dishes for that guest count.' }, 400)

  const picked = dishes.results.filter((dish) =>
    (dish.kind === 'main' ? input.mains : input.sides).includes(dish.id),
  )
  if (picked.length !== input.mains.length + input.sides.length)
    return c.json({ error: 'One of your dishes is no longer available. Pick another one.' }, 400)

  const total = input.guests * tier.price_per_head_cents
  const deposit = Math.round((total * (settings.deposit_percent ?? 0)) / 100)

  const ref = await createRef(db)

  await db.batch([
    saveCustomer(db, input),
    db
      .prepare(
        `INSERT INTO bookings (ref, customer_id, guests, occasion, event_date, serve_time, method, address,
           dietary_notes, tier_id, price_per_head_cents, total_cents, deposit_cents)
         VALUES (?, (SELECT id FROM customers WHERE phone = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        ref,
        input.phone,
        input.guests,
        input.occasion,
        input.eventDate,
        input.serveTime,
        input.method,
        input.address,
        input.dietaryNotes,
        tier.id,
        tier.price_per_head_cents,
        total,
        deposit,
      ),
    ...picked.map((dish) =>
      db
        .prepare(
          `INSERT INTO booking_dishes (booking_id, dish_id, dish_name)
           VALUES ((SELECT id FROM bookings WHERE ref = ?), ?, ?)`,
        )
        .bind(ref, dish.id, dish.name),
    ),
    db
      .prepare(
        `INSERT INTO status_history (entity, entity_id, to_status, actor)
         VALUES ('booking', (SELECT id FROM bookings WHERE ref = ?), 'requested', 'customer')`,
      )
      .bind(ref),
    db
      .prepare(
        `INSERT INTO notifications (booking_id, kind, body)
         VALUES ((SELECT id FROM bookings WHERE ref = ?), 'booking_requested', ?)`,
      )
      .bind(ref, `${ref}: new request, ${input.guests} guests`),
  ])

  return c.json({ ref, total_cents: total, deposit_cents: deposit }, 201)
})

// This is a POST so the mobile number stays out of the URL.
bookingRoutes.post('/:ref/lookup', limitTries, async (c) => {
  const db = c.env.DB
  const booking = await findBooking(db, c.req.param('ref'), await c.req.json().catch(() => null))
  if (!booking) return c.json({ error: NOT_FOUND }, 404)

  const { id, ...details } = booking
  const [settings, receipt] = await Promise.all([
    getSettings(db),
    getWaitingReceipt(db, 'booking', id),
  ])
  return c.json({
    ...details,
    receipt_no: receipt,
    // Only people with a booked event see the address.
    pickup_address: details.status === 'booked' ? settings.pickup_address : null,
    reply_hours: settings.reply_hours,
    payid: settings.payid,
    payid_name: settings.payid_name,
  })
})

bookingRoutes.post('/:ref/payment', limitTries, limitUpload, async (c) => {
  const db = c.env.DB
  const ref = c.req.param('ref')
  const body = await c.req.parseBody().catch(() => null)
  const booking = await findBooking(db, ref, body)
  if (!booking) return c.json({ error: NOT_FOUND }, 404)

  const receipt = body && readText(body, 'receipt_no')
  if (!receipt) return c.json({ error: 'Enter the receipt number from your bank.' }, 400)

  if (!canMoveBooking(booking.status, 'payment_submitted'))
    return c.json({ error: 'This booking is not waiting for a payment.' }, 409)

  const { id, status, deposit_cents } = booking
  const target = { entity: 'booking' as const, id, ref, amountCents: deposit_cents, from: status }
  const error = await submitPayment(c.env, target, receipt, body.screenshot)
  return error ? c.json({ error }, 409) : c.json({ status: 'payment_submitted' })
})
