import { Hono } from 'hono'
import { cleanPhone } from '../../../shared/booking.ts'
import { canMoveOrder, type OrderStatus } from '../../../shared/status.ts'
import { isObject, readText } from '../lib/input.ts'
import { limitNew, limitText, limitTries } from '../lib/limit-tries.ts'
import { getWaitingReceipt, submitPayment } from '../lib/payments.ts'
import { createRef, getSettings, readWhenOff, saveCustomer } from '../lib/records.ts'
import { limitUpload } from '../lib/images.ts'
import { payBy } from '../lib/unpaid-orders.ts'

type Line = { item_id: number; qty: number }

type OrderRow = {
  id: number
  status: OrderStatus
  pickup_day: string
  pickup_window: string
  total_cents: number
  pay_by: string
  reject_reason: string | null
}

const isLine = (value: unknown): value is Line =>
  isObject(value) && Number.isInteger(value.item_id) && Number.isInteger(value.qty) && Number(value.qty) > 0

// Returns the checked order, or the message to show when something is wrong.
const parseOrder = (body: unknown) => {
  if (!isObject(body)) return 'The order could not be read.'

  const { lines, pickup_day } = body
  if (!Array.isArray(lines) || !lines.length || !lines.every(isLine)) return 'Add an item first.'
  if (new Set(lines.map((line) => line.item_id)).size !== lines.length) return 'Add each item once.'
  if (typeof pickup_day !== 'string') return 'Choose a pickup day.'

  const name = readText(body, 'name')
  const phone = cleanPhone(readText(body, 'phone') ?? '')
  if (!name) return 'Enter your name.'
  if (!phone) return 'Enter an Australian mobile number.'
  return { lines, pickupDay: pickup_day, name, phone }
}

// Refs are easy to guess, so the mobile number must match as well.
const findOrder = (db: D1Database, ref: string, body: unknown) => {
  const phone = isObject(body) && typeof body.phone === 'string' && cleanPhone(body.phone)
  if (!phone) return null
  return db
    .prepare(
      `SELECT o.id, o.status, o.pickup_day, w.pickup_window, o.total_cents,
         strftime('%Y-%m-%dT%H:%M:%SZ', ${payBy}) AS pay_by,
         (SELECT p.reject_reason FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS reject_reason
       FROM orders o
         JOIN customers c ON c.id = o.customer_id
         JOIN drop_weeks w ON w.id = o.drop_week_id
       WHERE o.ref = ? AND c.phone = ?`,
    )
    .bind(ref, phone)
    .first<OrderRow>()
}

const NOT_FOUND = 'We could not find an order with that number and mobile number.'

export const orderRoutes = new Hono<{ Bindings: Env }>()

orderRoutes.post('/', limitNew, limitText, async (c) => {
  const input = parseOrder(await c.req.json().catch(() => null))
  if (typeof input === 'string') return c.json({ error: input }, 400)

  const db = c.env.DB
  const week = await db
    .prepare(
      `SELECT id, pickup_days FROM drop_weeks
       WHERE status = 'live' AND datetime(cutoff_at) > datetime('now')`,
    )
    .first<{ id: number; pickup_days: string }>()
  if (!week) return c.json({ error: 'Pre-orders are closed for this week.' }, 409)
  if (!(JSON.parse(week.pickup_days) as string[]).includes(input.pickupDay))
    return c.json({ error: 'Choose one of the pickup days for this week.' }, 400)

  const { results: items } = await db
    .prepare('SELECT id, price_cents FROM drop_items WHERE drop_week_id = ? AND active = 1')
    .bind(week.id)
    .all<{ id: number; price_cents: number }>()
  const lines = input.lines.flatMap((line) => {
    const item = items.find((other) => other.id === line.item_id)
    return item ? { ...line, price: item.price_cents } : []
  })
  if (lines.length !== input.lines.length)
    return c.json({ error: 'One of your items is no longer on the menu.' }, 409)

  const total = lines.reduce((sum, line) => sum + line.qty * line.price, 0)
  const ref = await createRef(db)

  try {
    // The table checks refuse more than the stock or order limit, which undoes the whole batch.
    await db.batch([
      db.prepare('UPDATE drop_weeks SET orders_held = orders_held + 1 WHERE id = ?').bind(week.id),
      ...lines.map((line) =>
        db.prepare('UPDATE drop_items SET held = held + ? WHERE id = ?').bind(line.qty, line.item_id),
      ),
      saveCustomer(db, input),
      db
        .prepare(
          `INSERT INTO orders (ref, customer_id, drop_week_id, pickup_day, total_cents)
           VALUES (?, (SELECT id FROM customers WHERE phone = ?), ?, ?, ?)`,
        )
        .bind(ref, input.phone, week.id, input.pickupDay, total),
      ...lines.map((line) =>
        db
          .prepare(
            `INSERT INTO order_lines (order_id, drop_item_id, qty, price_cents)
             VALUES ((SELECT id FROM orders WHERE ref = ?), ?, ?, ?)`,
          )
          .bind(ref, line.item_id, line.qty, line.price),
      ),
      db
        .prepare(
          `INSERT INTO status_history (entity, entity_id, to_status, actor)
           VALUES ('order', (SELECT id FROM orders WHERE ref = ?), 'awaiting_payment', 'customer')`,
        )
        .bind(ref),
      db
        .prepare(
          `INSERT INTO notifications (order_id, kind, body, read_at)
           VALUES ((SELECT id FROM orders WHERE ref = ?), 'order_placed', ?, ${readWhenOff('orders')})`,
        )
        .bind(ref, `${ref}: new weekly drop order, waiting for payment`),
    ])
  } catch (error) {
    if (!String(error).includes('CHECK constraint failed')) throw error
    return c.json({ error: 'Sold out while you were ordering. Check what is left and try again.' }, 409)
  }

  return c.json({ ref, total_cents: total }, 201)
})

// This is a POST so the mobile number stays out of the URL.
orderRoutes.post('/:ref/lookup', limitTries, limitText, async (c) => {
  const db = c.env.DB
  const order = await findOrder(db, c.req.param('ref'), await c.req.json().catch(() => null))
  if (!order) return c.json({ error: NOT_FOUND }, 404)

  const { id, ...details } = order
  const [settings, receipt, lines] = await Promise.all([
    getSettings(db),
    getWaitingReceipt(db, 'order', id),
    db
      .prepare(
        `SELECT i.name, l.qty, l.price_cents FROM order_lines l
         JOIN drop_items i ON i.id = l.drop_item_id WHERE l.order_id = ? ORDER BY i.sort_order, i.id`,
      )
      .bind(id)
      .all(),
  ])
  return c.json({
    ...details,
    lines: lines.results,
    receipt_no: receipt,
    // Only people with a paid order see the address.
    pickup_address: details.status === 'paid' ? settings.pickup_address : null,
    payid: settings.payid,
    payid_name: settings.payid_name,
  })
})

orderRoutes.post('/:ref/payment', limitTries, limitUpload, async (c) => {
  const db = c.env.DB
  const ref = c.req.param('ref')
  const body = await c.req.parseBody().catch(() => null)
  const order = await findOrder(db, ref, body)
  if (!order) return c.json({ error: NOT_FOUND }, 404)

  const receipt = body && readText(body, 'receipt_no')
  if (!receipt) return c.json({ error: 'Enter the receipt number from your bank.' }, 400)
  if (!canMoveOrder(order.status, 'payment_submitted'))
    return c.json({ error: 'This order is not waiting for a payment.' }, 409)

  const { id, status, total_cents } = order
  const target = { entity: 'order' as const, id, ref, amountCents: total_cents, from: status }
  const error = await submitPayment(c.env, target, receipt, body.screenshot)
  return error ? c.json({ error }, 409) : c.json({ status: 'payment_submitted' })
})
