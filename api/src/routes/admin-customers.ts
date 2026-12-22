import { Hono } from 'hono'
import type { OwnerEnv } from '../lib/auth.ts'
import { likeText } from '../lib/input.ts'

export const customerRoutes = new Hono<OwnerEnv>()

// Declined and cancelled bookings and unpaid orders do not count.
customerRoutes.get('/', async (c) => {
  const search = (c.req.query('q') ?? '').trim()
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM (
       SELECT c.id, c.name, c.phone, c.email,
         COUNT(CASE WHEN x.kind = 'booking' THEN 1 END) AS bookings,
         COUNT(CASE WHEN x.kind = 'order' THEN 1 END) AS orders,
         COALESCE(SUM(x.total_cents), 0) AS total_cents,
         MAX(x.day) AS last_day
       FROM customers c LEFT JOIN (
         SELECT customer_id, 'booking' AS kind, total_cents, event_date AS day
         FROM bookings WHERE status IN ('booked', 'completed')
         UNION ALL
         SELECT customer_id, 'order', total_cents, pickup_day
         FROM orders WHERE status IN ('paid', 'picked_up')
       ) x ON x.customer_id = c.id
       WHERE c.name LIKE ?1 ESCAPE '\\' OR c.phone LIKE ?2 ESCAPE '\\'
       GROUP BY c.id
     ) ORDER BY last_day IS NULL, last_day DESC, id DESC LIMIT 200`,
  )
    .bind(likeText(search), likeText(search.replaceAll(' ', '')))
    .all()
  return c.json({ customers: results })
})
