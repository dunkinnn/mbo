import { Hono } from 'hono'
import { limits } from '../../../shared/booking.ts'
import {
  addDays,
  daysBetween,
  fromMelbourne,
  isRealDate,
  melbourneDate,
  mondayOf,
  toMelbourne,
} from '../../../shared/melbourne.ts'
import type { OwnerEnv } from '../lib/auth.ts'
import { limitUpload, saveImage } from '../lib/images.ts'
import { isObject, readText } from '../lib/input.ts'

type Week = {
  id: number
  week_start: string
  cutoff_at: string
  pickup_days: string
  pickup_window: string
  max_orders: number | null
  orders_held: number
  status: 'draft' | 'live' | 'closed'
}

type SavedItem = { id: number; name: string; held: number; ordered: 0 | 1 }

const MAX_ITEMS = 30
const NOT_FOUND = 'There is no week like that.'

const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= max

const parseItem = (item: unknown) => {
  if (!isObject(item)) return 'The items could not be read.'
  const { id = null, price_cents, stock, active, photo_url = null } = item
  const name = readText(item, 'item_name')
  const description = readText(item, 'item_description')
  if (!name) return `Give every item a name of up to ${limits.item_name} characters.`
  if (description === null) return `The description of ${name} is too long.`
  if (id !== null && !Number.isInteger(id)) return 'The items could not be read.'
  if (!isCount(price_cents, 100_000) || !price_cents) return `Enter a price for ${name}.`
  if (!isCount(stock, 10_000)) return `Enter the portions for ${name}.`
  if (photo_url !== null && !/^\/api\/photos\/[0-9a-f]{32}$/.test(String(photo_url)))
    return `The photo of ${name} could not be read.`
  return {
    id: id as number | null,
    name,
    description,
    price: price_cents,
    stock,
    active: active ? 1 : 0,
    photo: photo_url as string | null,
  }
}

// Returns the checked week, or the message to show when something is wrong.
const parseWeek = (body: unknown, weekStart: string) => {
  if (!isObject(body)) return 'The menu could not be read.'
  const { max_orders, pickup_days, cutoff, items } = body
  if (max_orders !== null && !isCount(max_orders, 10_000)) return 'Enter a number for the order limit.'
  if (
    !Array.isArray(pickup_days) ||
    !pickup_days.length ||
    new Set(pickup_days).size !== pickup_days.length ||
    !pickup_days.every((day) => isRealDate(day) && mondayOf(day) === weekStart)
  )
    return 'Choose at least one pickup day in this week.'
  const days = (pickup_days as string[]).toSorted()
  const window = readText(body, 'pickup_window')
  if (!window) return 'Enter the pickup window, like 5 to 8 PM.'
  if (typeof cutoff !== 'string' || !/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(cutoff) || !isRealDate(cutoff.slice(0, 10)))
    return 'Enter when pre-orders close.'
  if (cutoff.slice(0, 10) > days[0]) return 'Pre-orders must close before the first pickup.'
  if (!Array.isArray(items) || items.length > MAX_ITEMS) return `Add up to ${MAX_ITEMS} items.`
  const parsed = items.map(parseItem)
  const problem = parsed.find((item) => typeof item === 'string')
  if (problem) return problem as string
  return {
    maxOrders: max_orders,
    days,
    window,
    cutoffAt: fromMelbourne(cutoff),
    items: parsed.filter((item) => typeof item !== 'string'),
  }
}

const findWeek = (db: D1Database, id: string) =>
  db
    .prepare(
      `SELECT id, week_start, cutoff_at, pickup_days, pickup_window, max_orders, orders_held, status
       FROM drop_weeks WHERE id = ?`,
    )
    .bind(id)
    .first<Week>()

export const weekRoutes = new Hono<OwnerEnv>()

weekRoutes.get('/', async (c) => {
  const { results } = await c.env.DB.prepare(
    'SELECT id, week_start, status FROM drop_weeks ORDER BY week_start DESC LIMIT 12',
  ).all()
  return c.json({ weeks: results })
})

// Starts the next draft as a copy of the newest week, with nothing sold yet.
weekRoutes.post('/', async (c) => {
  const db = c.env.DB
  const draft = await db.prepare("SELECT id FROM drop_weeks WHERE status = 'draft'").first()
  if (draft) return c.json({ error: 'You already have a draft. Publish it first.' }, 409)

  const last = await db.prepare('SELECT * FROM drop_weeks ORDER BY week_start DESC LIMIT 1').first<Week>()
  const thisMonday = mondayOf(melbourneDate(Date.now()))
  const next = last ? addDays(last.week_start, 7) : addDays(thisMonday, 7)
  const start = next > thisMonday ? next : thisMonday
  const shift = last ? daysBetween(last.week_start, start) : 0
  const days = last
    ? (JSON.parse(last.pickup_days) as string[]).map((day) => addDays(day, shift))
    : [addDays(start, 4)]
  // The cut-off keeps its Melbourne time when daylight saving starts or ends.
  const [date, time] = last ? toMelbourne(new Date(last.cutoff_at)).split('T') : [addDays(start, 2), '22:00']

  const results = await db.batch<{ id: number }>([
    db
      .prepare(
        `INSERT INTO drop_weeks (week_start, cutoff_at, pickup_days, pickup_window, max_orders)
         VALUES (?, ?, ?, ?, ?) RETURNING id`,
      )
      .bind(
        start,
        fromMelbourne(`${addDays(date, shift)}T${time}`),
        JSON.stringify(days),
        last?.pickup_window ?? '[5 to 8 PM]',
        last?.max_orders ?? null,
      ),
    db
      .prepare(
        `INSERT INTO drop_items (drop_week_id, name, description, price_cents, stock, active, photo_url, sort_order)
         SELECT (SELECT id FROM drop_weeks WHERE week_start = ?), name, description, price_cents, stock, active,
           photo_url, sort_order
         FROM drop_items WHERE drop_week_id = ?`,
      )
      .bind(start, last?.id ?? 0),
  ])
  return c.json({ id: results[0].results[0].id }, 201)
})

weekRoutes.get('/:id', async (c) => {
  const db = c.env.DB
  const week = await findWeek(db, c.req.param('id'))
  if (!week) return c.json({ error: NOT_FOUND }, 404)
  const { results: items } = await db
    .prepare(
      `SELECT i.id, i.name, i.description, i.price_cents, i.stock, i.held, i.active, i.photo_url,
         EXISTS (SELECT 1 FROM order_lines l WHERE l.drop_item_id = i.id) AS ordered
       FROM drop_items i WHERE i.drop_week_id = ? ORDER BY i.sort_order, i.id`,
    )
    .bind(week.id)
    .all()
  return c.json({
    ...week,
    pickup_days: JSON.parse(week.pickup_days) as string[],
    cutoff: toMelbourne(new Date(week.cutoff_at)),
    items,
  })
})

weekRoutes.post('/:id', async (c) => {
  const db = c.env.DB
  const week = await findWeek(db, c.req.param('id'))
  if (!week) return c.json({ error: NOT_FOUND }, 404)
  if (week.status === 'closed') return c.json({ error: 'This week is closed, so it cannot change.' }, 409)
  const input = parseWeek(await c.req.json().catch(() => null), week.week_start)
  if (typeof input === 'string') return c.json({ error: input }, 400)

  const [saved, days] = await Promise.all([
    db
      .prepare(
        `SELECT id, name, held, EXISTS (SELECT 1 FROM order_lines l WHERE l.drop_item_id = i.id) AS ordered
         FROM drop_items i WHERE drop_week_id = ?`,
      )
      .bind(week.id)
      .all<SavedItem>(),
    db
      .prepare("SELECT DISTINCT pickup_day FROM orders WHERE drop_week_id = ? AND status <> 'cancelled'")
      .bind(week.id)
      .all<{ pickup_day: string }>(),
  ])
  const ids = input.items.flatMap((item) => item.id ?? [])
  if (new Set(ids).size !== ids.length || !ids.every((id) => saved.results.some((item) => item.id === id)))
    return c.json({ error: 'The menu changed. Refresh the page and try again.' }, 409)

  const removed = saved.results.filter((item) => !ids.includes(item.id))
  const ordered = removed.find((item) => item.ordered)
  if (ordered) return c.json({ error: `${ordered.name} was already ordered. Hide it instead.` }, 409)
  const short = saved.results.find((item) => input.items.some(({ id, stock }) => id === item.id && stock < item.held))
  if (short) return c.json({ error: `${short.held} portions of ${short.name} are already ordered.` }, 409)
  if (input.maxOrders !== null && input.maxOrders < week.orders_held)
    return c.json({ error: `There are already ${week.orders_held} orders this week.` }, 409)
  if (!days.results.every((order) => input.days.includes(order.pickup_day)))
    return c.json({ error: 'Someone already ordered for a pickup day you removed.' }, 409)

  try {
    await db.batch([
      db
        .prepare(
          `UPDATE drop_weeks SET max_orders = ?, pickup_days = ?, pickup_window = ?, cutoff_at = ? WHERE id = ?`,
        )
        .bind(input.maxOrders, JSON.stringify(input.days), input.window, input.cutoffAt, week.id),
      ...removed.map((item) => db.prepare('DELETE FROM drop_items WHERE id = ?').bind(item.id)),
      ...input.items.map((item, order) =>
        item.id
          ? db
              .prepare(
                `UPDATE drop_items SET name = ?, description = ?, price_cents = ?, stock = ?, active = ?,
                   photo_url = ?, sort_order = ? WHERE id = ?`,
              )
              .bind(item.name, item.description, item.price, item.stock, item.active, item.photo, order, item.id)
          : db
              .prepare(
                `INSERT INTO drop_items (name, description, price_cents, stock, active, photo_url, sort_order,
                   drop_week_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              )
              .bind(item.name, item.description, item.price, item.stock, item.active, item.photo, order, week.id),
      ),
    ])
  } catch (error) {
    // The table checks catch an order that arrived while this was saving.
    if (!String(error).includes('constraint failed')) throw error
    return c.json({ error: 'Someone just ordered. Refresh the page and try again.' }, 409)
  }
  return c.json({ ok: true })
})

weekRoutes.post('/:id/publish', async (c) => {
  const db = c.env.DB
  const week = await findWeek(db, c.req.param('id'))
  if (!week) return c.json({ error: NOT_FOUND }, 404)
  if (week.status !== 'draft') return c.json({ error: 'This week is already published.' }, 409)
  if (new Date(week.cutoff_at).getTime() <= Date.now())
    return c.json({ error: 'The closing time has already passed. Choose a later one.' }, 400)
  const item = await db
    .prepare('SELECT 1 FROM drop_items WHERE drop_week_id = ? AND active = 1 AND stock > 0')
    .bind(week.id)
    .first()
  if (!item) return c.json({ error: 'Show at least one item with portions first.' }, 400)

  // Only one week can be live, so the old one closes first.
  await db.batch([
    db.prepare("UPDATE drop_weeks SET status = 'closed' WHERE status = 'live'"),
    db.prepare("UPDATE drop_weeks SET status = 'live' WHERE id = ? AND status = 'draft'").bind(week.id),
  ])
  return c.json({ status: 'live' })
})

export const uploadPhoto = new Hono<OwnerEnv>()

uploadPhoto.post('/', limitUpload, async (c) => {
  const body = await c.req.parseBody().catch(() => null)
  const saved = await saveImage(c.env.FILES, 'photos', body?.photo)
  if ('error' in saved) return c.json({ error: saved.error }, 400)
  if (!saved.key) return c.json({ error: 'Choose a photo.' }, 400)
  return c.json({ photo_url: `/api/${saved.key}` }, 201)
})
