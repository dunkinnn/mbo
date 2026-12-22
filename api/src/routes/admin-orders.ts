import { Hono, type Context } from 'hono'
import { canMoveOrder, type OrderStatus } from '../../../shared/status.ts'
import type { OwnerEnv } from '../lib/auth.ts'
import { moveStatus } from '../lib/move-status.ts'

type OrderRow = { id: number; ref: string; status: OrderStatus }

const NOT_FOUND = 'There is no order with that number.'
const CHANGED = 'This order was already changed. Refresh the page to see it.'

// Reads orders with their food and latest payment, so the list and the order page match.
const listOrders = async (db: D1Database, where: string, value: string | number) => {
  const { results } = await db
    .prepare(
      `SELECT o.ref, o.status, o.pickup_day, o.total_cents, w.pickup_window,
         (SELECT pickup_address FROM settings) AS pickup_address,
         strftime('%Y-%m-%dT%H:%M:%SZ', o.created_at) AS created_at,
         c.name, c.phone, c.email,
         (SELECT json_group_array(json_object('name', i.name, 'qty', l.qty, 'price_cents', l.price_cents))
          FROM order_lines l JOIN drop_items i ON i.id = l.drop_item_id WHERE l.order_id = o.id) AS lines,
         (SELECT json_object('id', p.id, 'amount_cents', p.amount_cents, 'receipt_no', p.receipt_no,
            'status', p.status, 'reject_reason', p.reject_reason, 'has_screenshot', p.screenshot_url IS NOT NULL,
            'created_at', strftime('%Y-%m-%dT%H:%M:%SZ', p.created_at))
          FROM payments p WHERE p.order_id = o.id ORDER BY p.id DESC LIMIT 1) AS payment
       FROM orders o JOIN customers c ON c.id = o.customer_id JOIN drop_weeks w ON w.id = o.drop_week_id
       WHERE ${where} ORDER BY o.pickup_day, o.id`,
    )
    .bind(value)
    .all<{ lines: string; payment: string | null }>()
  return results.map((row) => ({
    ...row,
    lines: JSON.parse(row.lines) as unknown,
    payment: row.payment && (JSON.parse(row.payment) as unknown),
  }))
}

export const adminOrderRoutes = new Hono<OwnerEnv>()

// Shows the live week unless the owner picks another one.
adminOrderRoutes.get('/', async (c) => {
  const db = c.env.DB
  const { results: weeks } = await db
    .prepare(
      `SELECT id, week_start, cutoff_at, pickup_days, status FROM drop_weeks
       WHERE status <> 'draft' ORDER BY status = 'live' DESC, week_start DESC LIMIT 12`,
    )
    .all<{ id: number; week_start: string; pickup_days: string }>()
  const wanted = c.req.query('week')
  const week = wanted ? weeks.find((other) => other.id === Number(wanted)) : weeks[0]
  if (wanted && !week) return c.json({ error: 'There is no week like that.' }, 404)
  // The published week before this one, so the page can show if sales went up.
  const before =
    week &&
    (await db
      .prepare(
        `SELECT COUNT(*) AS orders,
           COALESCE(SUM(CASE WHEN status IN ('paid', 'picked_up') THEN total_cents END), 0) AS paid_cents
         FROM orders WHERE status IN ('payment_submitted', 'paid', 'picked_up') AND drop_week_id = (
           SELECT id FROM drop_weeks WHERE status <> 'draft' AND week_start < ? ORDER BY week_start DESC LIMIT 1
         )`,
      )
      .bind(week.week_start)
      .first<{ orders: number; paid_cents: number }>())
  return c.json({
    before: before ?? { orders: 0, paid_cents: 0 },
    week: week ? { ...week, pickup_days: JSON.parse(week.pickup_days) as string[] } : null,
    weeks,
    orders: week ? await listOrders(db, 'o.drop_week_id = ?', week.id) : [],
  })
})

adminOrderRoutes.get('/:ref', async (c) => {
  const [order] = await listOrders(c.env.DB, 'o.ref = ?', c.req.param('ref'))
  return order ? c.json(order) : c.json({ error: NOT_FOUND }, 404)
})

const findOrder = (c: Context<OwnerEnv>) =>
  c.env.DB.prepare('SELECT id, ref, status FROM orders WHERE ref = ?').bind(c.req.param('ref')).first<OrderRow>()

adminOrderRoutes.post('/:ref/picked-up', async (c) => {
  const order = await findOrder(c)
  if (!order) return c.json({ error: NOT_FOUND }, 404)
  if (!canMoveOrder(order.status, 'picked_up')) return c.json({ error: CHANGED }, 409)
  const moved = await moveStatus(c.env.DB, 'order', order, 'picked_up', 'picked up')
  return moved ? c.json({ status: 'picked_up' }) : c.json({ error: CHANGED }, 409)
})

adminOrderRoutes.post('/:ref/cancel', async (c) => {
  const db = c.env.DB
  const order = await findOrder(c)
  if (!order) return c.json({ error: NOT_FOUND }, 404)
  if (!canMoveOrder(order.status, 'cancelled')) return c.json({ error: CHANGED }, 409)

  // Puts the portions back on sale, but only when the order has not changed yet.
  const stillSame = 'SELECT id FROM orders WHERE id = ? AND status = ?'
  const moved = await moveStatus(db, 'order', order, 'cancelled', 'cancelled, portions are back on sale', [
    db
      .prepare(
        `UPDATE drop_items SET held = held - (
           SELECT l.qty FROM order_lines l WHERE l.drop_item_id = drop_items.id AND l.order_id = ?
         )
         WHERE id IN (SELECT drop_item_id FROM order_lines WHERE order_id IN (${stillSame}))`,
      )
      .bind(order.id, order.id, order.status),
    db
      .prepare(
        `UPDATE drop_weeks SET orders_held = orders_held - 1
         WHERE id = (SELECT drop_week_id FROM orders WHERE id = ? AND status = ?)`,
      )
      .bind(order.id, order.status),
  ])
  return moved ? c.json({ status: 'cancelled' }) : c.json({ error: CHANGED }, 409)
})
