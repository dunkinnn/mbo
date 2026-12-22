import { Hono } from 'hono'
import type { OwnerEnv } from '../lib/auth.ts'
import { isObject } from '../lib/input.ts'

export const notificationRoutes = new Hono<OwnerEnv>()

notificationRoutes.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    `SELECT n.id, n.body, strftime('%Y-%m-%dT%H:%M:%SZ', n.created_at) AS created_at,
       n.read_at IS NOT NULL AS is_read, n.drop_week_id,
       b.ref AS booking_ref, b.status AS booking_status, o.ref AS order_ref, o.status AS order_status
     FROM notifications n LEFT JOIN bookings b ON b.id = n.booking_id LEFT JOIN orders o ON o.id = n.order_id
     ORDER BY n.id DESC LIMIT 100`,
  ).all()
  return c.json({ notifications: results })
})

// Marks one alert as read, or all of them when no id is sent.
notificationRoutes.post('/read', async (c) => {
  const body: unknown = await c.req.json().catch(() => null)
  const id = isObject(body) && Number.isInteger(body.id) ? Number(body.id) : null
  await c.env.DB.prepare(
    'UPDATE notifications SET read_at = CURRENT_TIMESTAMP WHERE read_at IS NULL AND (?1 IS NULL OR id = ?1)',
  )
    .bind(id)
    .run()
  return c.json({ ok: true })
})
