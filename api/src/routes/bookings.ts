import { Hono } from 'hono'
import { cleanPhone, type Method } from '../../../shared/booking.ts'
import { canMoveBooking, type BookingStatus } from '../../../shared/status.ts'
import { createBooking } from '../lib/create-booking.ts'
import { isObject, readText } from '../lib/input.ts'
import { limitNew, limitText, limitTries } from '../lib/limit-tries.ts'
import { getWaitingReceipt, submitPayment } from '../lib/payments.ts'
import { getSettings } from '../lib/records.ts'
import { limitUpload } from '../lib/images.ts'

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

bookingRoutes.post('/', limitNew, limitText, async (c) => {
  const saved = await createBooking(c.env.DB, await c.req.json().catch(() => null), 'customer')
  return 'error' in saved ? c.json(saved, 400) : c.json(saved, 201)
})

// This is a POST so the mobile number stays out of the URL.
bookingRoutes.post('/:ref/lookup', limitTries, limitText, async (c) => {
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
