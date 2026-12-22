import { Hono } from 'hono'
import { limits } from '../../../shared/booking.ts'
import type { OwnerEnv } from '../lib/auth.ts'
import { isCount, isIdList, isObject, isPhoto, readText } from '../lib/input.ts'

type SavedDish = { id: number; name: string; kind: 'main' | 'side'; active: 0 | 1; used: 0 | 1 }

const NOT_FOUND = 'There is no dish like that.'

const LIST = `SELECT id, kind, name, description, photo_url, active, drop_price_cents,
    EXISTS (SELECT 1 FROM booking_dishes b WHERE b.dish_id = d.id) AS used
  FROM catering_dishes d WHERE deleted = 0`

export const listDishes = async (db: D1Database) =>
  (await db.prepare(`${LIST} ORDER BY kind, sort_order, id`).all<SavedDish>()).results

// Returns the checked dish, or the message to show when something is wrong.
const parseDish = (dish: unknown) => {
  if (!isObject(dish)) return 'The dish could not be read.'
  const { kind, photo_url = null, drop_price_cents: price = null } = dish
  const name = readText(dish, 'item_name')
  const description = readText(dish, 'item_description')
  if (!name) return `Give the dish a name of up to ${limits.item_name} characters.`
  if (description === null) return 'The description is too long.'
  if (kind !== 'main' && kind !== 'side') return 'Choose main or side.'
  if (price !== null && (!isCount(price, 100_000) || !price)) return 'Enter a weekly drop price, or leave it empty.'
  if (photo_url !== null && !isPhoto(photo_url)) return 'The photo could not be read.'
  return { kind, name, description, price: price as number | null, photo: photo_url as string | null }
}

export const dishRoutes = new Hono<OwnerEnv>()

dishRoutes.get('/', async (c) => c.json({ dishes: await listDishes(c.env.DB) }))

// A new dish starts away from the website until the owner picks it for a menu.
dishRoutes.post('/', async (c) => {
  const input = parseDish(await c.req.json().catch(() => null))
  if (typeof input === 'string') return c.json({ error: input }, 400)
  const dish = await c.env.DB.prepare(
    `INSERT INTO catering_dishes (kind, name, description, photo_url, drop_price_cents, active, sort_order)
     VALUES (?, ?, ?, ?, ?, 0, (SELECT coalesce(max(sort_order), 0) + 1 FROM catering_dishes)) RETURNING id`,
  )
    .bind(input.kind, input.name, input.description, input.photo, input.price)
    .first<{ id: number }>()
  return c.json({ id: dish?.id }, 201)
})

// Puts the picked dishes on the catering menu, or takes them off.
dishRoutes.post('/website', async (c) => {
  const db = c.env.DB
  const body = await c.req.json().catch(() => null)
  if (!isObject(body) || !isIdList(body.ids) || !body.ids.length) return c.json({ error: 'Choose a dish.' }, 400)
  const ids = body.ids
  const dishes = await listDishes(db)
  if (!ids.every((id) => dishes.some((dish) => dish.id === id))) return c.json({ error: NOT_FOUND }, 404)
  if (!body.active)
    for (const kind of ['main', 'side']) {
      const shown = dishes.filter((dish) => dish.kind === kind && dish.active)
      if (shown.length && shown.every((dish) => ids.includes(dish.id)))
        return c.json({ error: `Keep at least 1 ${kind} on the website. Add another one first.` }, 409)
    }
  await db.batch(
    ids.map((id) =>
      db.prepare('UPDATE catering_dishes SET active = ? WHERE id = ?').bind(body.active ? 1 : 0, id),
    ),
  )
  return c.json({ ok: true })
})

const findDish = (db: D1Database, id: string) => db.prepare(`${LIST} AND id = ?`).bind(id).first<SavedDish>()

// Bookings and weekly drops keep the name they were made with.
dishRoutes.post('/:id', async (c) => {
  const db = c.env.DB
  const dish = await findDish(db, c.req.param('id'))
  if (!dish) return c.json({ error: NOT_FOUND }, 404)
  const input = parseDish(await c.req.json().catch(() => null))
  if (typeof input === 'string') return c.json({ error: input }, 400)
  if (input.kind !== dish.kind && (dish.active || dish.used))
    return c.json({ error: `${dish.name} is on the website or in a booking, so it stays a ${dish.kind}.` }, 409)
  await db
    .prepare(
      `UPDATE catering_dishes SET kind = ?, name = ?, description = ?, photo_url = ?, drop_price_cents = ?
       WHERE id = ?`,
    )
    .bind(input.kind, input.name, input.description, input.photo, input.price, dish.id)
    .run()
  return c.json({ id: dish.id })
})

// Deleting also takes the dish off the website, and bookings that have it keep showing it.
dishRoutes.post('/:id/delete', async (c) => {
  const db = c.env.DB
  const dish = await findDish(db, c.req.param('id'))
  if (!dish) return c.json({ error: NOT_FOUND }, 404)
  await db.batch([
    db.prepare('UPDATE catering_dishes SET active = 0, deleted = 1 WHERE id = ?').bind(dish.id),
    db
      .prepare('DELETE FROM catering_dishes WHERE id = ?1 AND id NOT IN (SELECT dish_id FROM booking_dishes)')
      .bind(dish.id),
  ])
  return c.json({ ok: true })
})
