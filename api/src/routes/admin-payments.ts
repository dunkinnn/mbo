import { Hono, type Context } from 'hono'
import type { BookingStatus, OrderStatus } from '../../../shared/status.ts'
import type { OwnerEnv } from '../lib/auth.ts'
import { sendImage } from '../lib/images.ts'
import { isObject, readText } from '../lib/input.ts'
import { moveStatus } from '../lib/move-status.ts'

type PaymentRow = {
  status: string
  booking_id: number | null
  order_id: number | null
  ref: string
  record_status: BookingStatus | OrderStatus
}

const CHANGED = 'This payment was already checked. Refresh the page to see it.'

const checkPayment = (result: 'confirmed' | 'rejected') => async (c: Context<OwnerEnv>) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const payment = await db
    .prepare(
      `SELECT p.status, p.booking_id, p.order_id, COALESCE(b.ref, o.ref) AS ref,
         COALESCE(b.status, o.status) AS record_status
       FROM payments p LEFT JOIN bookings b ON b.id = p.booking_id LEFT JOIN orders o ON o.id = p.order_id
       WHERE p.id = ?`,
    )
    .bind(id)
    .first<PaymentRow>()
  if (!payment) return c.json({ error: 'There is no payment like that.' }, 404)
  if (payment.status !== 'submitted' || payment.record_status !== 'payment_submitted')
    return c.json({ error: CHANGED }, 409)

  const confirmed = result === 'confirmed'
  const body: unknown = await c.req.json().catch(() => null)
  const reason = confirmed ? null : isObject(body) && readText(body, 'reason')
  if (!confirmed && !reason) return c.json({ error: 'Enter what does not match.' }, 400)

  const update = db
    .prepare(
      `UPDATE payments SET status = ?, reject_reason = ?, checked_by = ?, checked_at = CURRENT_TIMESTAMP
       WHERE id = ? AND status = 'submitted'`,
    )
    .bind(result, reason || null, c.get('ownerId'), id)
  const record = { ref: payment.ref, status: 'payment_submitted' as const }
  const noMatch = 'payment does not match'

  try {
    const moved = payment.booking_id
      ? await moveStatus(
          db,
          'booking',
          { ...record, id: payment.booking_id },
          confirmed ? 'booked' : 'quoted',
          confirmed ? 'paid and booked' : noMatch,
          [update],
        )
      : await moveStatus(
          db,
          'order',
          { ...record, id: payment.order_id! },
          confirmed ? 'paid' : 'awaiting_payment',
          confirmed ? 'paid' : noMatch,
          [update],
        )
    return moved ? c.json({ ok: true }) : c.json({ error: CHANGED }, 409)
  } catch (error) {
    if (!String(error).includes('UNIQUE constraint failed')) throw error
    return c.json({ error: 'That receipt number is already confirmed on another payment.' }, 409)
  }
}

export const paymentRoutes = new Hono<OwnerEnv>()

paymentRoutes.get('/:id/screenshot', async (c) => {
  const payment = await c.env.DB.prepare('SELECT screenshot_url FROM payments WHERE id = ?')
    .bind(c.req.param('id'))
    .first<{ screenshot_url: string | null }>()
  return sendImage(c.env.FILES, payment?.screenshot_url, 'private, no-store')
})

paymentRoutes.post('/:id/confirm', checkPayment('confirmed'))
paymentRoutes.post('/:id/reject', checkPayment('rejected'))
