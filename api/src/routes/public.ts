import { Hono } from 'hono'
import { sendImage } from '../lib/images.ts'

type DropWeek = {
  id: number
  week_start: string
  cutoff_at: string
  pickup_days: string
  pickup_window: string
  orders_left: number | null
}

type DropItem = {
  id: number
  name: string
  description: string | null
  price_cents: number
  photo_url: string | null
  left: number
}

export const publicRoutes = new Hono<{ Bindings: Env }>()

publicRoutes.get('/menu', async (c) => {
  const [tiers, dishes, settings] = await c.env.DB.batch([
    c.env.DB.prepare(
      `SELECT id, min_guests, max_guests, price_per_head_cents, mains_allowed, sides_allowed
       FROM catering_tiers WHERE active = 1 ORDER BY min_guests`,
    ),
    c.env.DB.prepare(
      `SELECT id, kind, name, description, photo_url
       FROM catering_dishes WHERE active = 1 ORDER BY kind, sort_order, id`,
    ),
    c.env.DB.prepare('SELECT deposit_percent, lead_time_days, delivery_info, reply_hours FROM settings WHERE id = 1'),
  ])
  return c.json({ tiers: tiers.results, dishes: dishes.results, ...(settings.results[0] as object) })
})

// The name, logo and Instagram that every page shows.
publicRoutes.get('/site', async (c) =>
  c.json(await c.env.DB.prepare('SELECT business_name, instagram, logo_url FROM settings WHERE id = 1').first()),
)

// A new photo gets a new name, so browsers can keep this one for a year.
publicRoutes.get('/photos/:name{[0-9a-f]+}', (c) =>
  sendImage(c.env.FILES, `photos/${c.req.param('name')}`, 'public, max-age=31536000, immutable'),
)

publicRoutes.get('/drops/current', async (c) => {
  const week = await c.env.DB.prepare(
    `SELECT id, week_start, cutoff_at, pickup_days, pickup_window, max_orders - orders_held AS orders_left
     FROM drop_weeks WHERE status = 'live' AND datetime(cutoff_at) > datetime('now')`,
  ).first<DropWeek>()
  if (!week) return c.json({ drop: null })

  const { results } = await c.env.DB.prepare(
    `SELECT id, name, description, price_cents, photo_url, stock - held AS "left"
     FROM drop_items WHERE drop_week_id = ? AND active = 1 ORDER BY sort_order, id`,
  )
    .bind(week.id)
    .all<DropItem>()

  const items = results.map((item) => ({ ...item, sold_out: item.left === 0 }))
  const sold_out = week.orders_left === 0 || items.every((item) => item.sold_out)
  return c.json({
    drop: { ...week, pickup_days: JSON.parse(week.pickup_days) as string[], sold_out, items },
  })
})
