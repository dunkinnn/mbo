import { Hono } from 'hono'
import { limits } from '../../../shared/booking.ts'
import type { OwnerEnv } from '../lib/auth.ts'
import { isCount, isObject, isPhoto, readText } from '../lib/input.ts'

type SavedDish = { id: number; name: string; used: 0 | 1 }

const MAX_DISHES = 60

const parseTier = (tier: unknown) => {
  if (!isObject(tier) || !Number.isInteger(tier.id)) return 'The prices could not be read.'
  const { id, price_per_head_cents: price, mains_allowed: mains, sides_allowed: sides } = tier
  if (!isCount(price, 100_000) || !price) return 'Enter a price for every guest group.'
  if (!isCount(mains, 20) || !mains || !isCount(sides, 20) || !sides)
    return 'Let every guest group pick at least 1 main and 1 side.'
  return { id: id as number, price, mains, sides }
}

const parseDish = (dish: unknown) => {
  if (!isObject(dish)) return 'The dishes could not be read.'
  const { id = null, kind, photo_url = null } = dish
  const name = readText(dish, 'item_name')
  const description = readText(dish, 'item_description')
  if (!name) return `Give every dish a name of up to ${limits.item_name} characters.`
  if (description === null) return `The description of ${name} is too long.`
  if ((id !== null && !Number.isInteger(id)) || (kind !== 'main' && kind !== 'side'))
    return 'The dishes could not be read.'
  if (photo_url !== null && !isPhoto(photo_url)) return `The photo of ${name} could not be read.`
  return {
    id: id as number | null,
    kind,
    name,
    description,
    active: dish.active ? 1 : 0,
    photo: photo_url as string | null,
  }
}

// Returns the checked menu, or the message to show when something is wrong.
const parseMenu = (body: unknown) => {
  if (!isObject(body) || !Array.isArray(body.tiers) || !Array.isArray(body.dishes))
    return 'The menu could not be read.'
  const { deposit_percent: deposit, lead_time_days: lead } = body
  if (deposit !== null && (!isCount(deposit, 100) || !deposit)) return 'Enter a deposit from 1 to 100 percent.'
  if (lead !== null && !isCount(lead, 365)) return 'Enter how many days ahead people must book.'
  if (body.dishes.length > MAX_DISHES) return `Add up to ${MAX_DISHES} dishes.`

  const tiers = body.tiers.map(parseTier)
  const dishes = body.dishes.map(parseDish)
  const problem = [...tiers, ...dishes].find((row) => typeof row === 'string')
  if (problem) return problem as string
  const ready = dishes.filter((dish) => typeof dish !== 'string')
  if (!['main', 'side'].every((kind) => ready.some((dish) => dish.kind === kind && dish.active)))
    return 'Show at least 1 main and 1 side on the site.'
  return { deposit, lead, tiers: tiers.filter((tier) => typeof tier !== 'string'), dishes: ready }
}

export const menuRoutes = new Hono<OwnerEnv>()

menuRoutes.get('/', async (c) => {
  const db = c.env.DB
  const [settings, tiers, dishes] = await Promise.all([
    db.prepare('SELECT deposit_percent, lead_time_days FROM settings WHERE id = 1').first(),
    db
      .prepare(
        `SELECT id, min_guests, max_guests, price_per_head_cents, mains_allowed, sides_allowed
         FROM catering_tiers WHERE active = 1 ORDER BY min_guests`,
      )
      .all(),
    db
      .prepare(
        `SELECT id, kind, name, description, photo_url, active,
           EXISTS (SELECT 1 FROM booking_dishes b WHERE b.dish_id = d.id) AS used
         FROM catering_dishes d ORDER BY kind, sort_order, id`,
      )
      .all(),
  ])
  return c.json({ ...settings, tiers: tiers.results, dishes: dishes.results })
})

// Bookings keep the price they were made with, so only new ones use this.
menuRoutes.post('/', async (c) => {
  const db = c.env.DB
  const input = parseMenu(await c.req.json().catch(() => null))
  if (typeof input === 'string') return c.json({ error: input }, 400)

  const [tiers, dishes] = await Promise.all([
    db.prepare('SELECT id FROM catering_tiers WHERE active = 1').all<{ id: number }>(),
    db
      .prepare(
        `SELECT id, name, EXISTS (SELECT 1 FROM booking_dishes b WHERE b.dish_id = d.id) AS used
         FROM catering_dishes d`,
      )
      .all<SavedDish>(),
  ])
  const ids = input.dishes.flatMap((dish) => dish.id ?? [])
  const known = (id: number) => dishes.results.some((dish) => dish.id === id)
  const sameTiers =
    input.tiers.length === tiers.results.length &&
    tiers.results.every(({ id }) => input.tiers.some((tier) => tier.id === id))
  if (!sameTiers || new Set(ids).size !== ids.length || !ids.every(known))
    return c.json({ error: 'The menu changed. Refresh the page and try again.' }, 409)

  const removed = dishes.results.filter((dish) => !ids.includes(dish.id))
  const used = removed.find((dish) => dish.used)
  if (used) return c.json({ error: `${used.name} is in a booking. Hide it instead.` }, 409)

  try {
    await db.batch([
      db
        .prepare('UPDATE settings SET deposit_percent = ?, lead_time_days = ? WHERE id = 1')
        .bind(input.deposit, input.lead),
      ...input.tiers.map((tier) =>
        db
          .prepare(
            'UPDATE catering_tiers SET price_per_head_cents = ?, mains_allowed = ?, sides_allowed = ? WHERE id = ?',
          )
          .bind(tier.price, tier.mains, tier.sides, tier.id),
      ),
      ...removed.map((dish) => db.prepare('DELETE FROM catering_dishes WHERE id = ?').bind(dish.id)),
      ...input.dishes.map((dish, order) =>
        dish.id
          ? db
              .prepare(
                `UPDATE catering_dishes SET name = ?, description = ?, photo_url = ?, active = ?, sort_order = ?
                 WHERE id = ?`,
              )
              .bind(dish.name, dish.description, dish.photo, dish.active, order, dish.id)
          : db
              .prepare(
                `INSERT INTO catering_dishes (name, description, photo_url, active, sort_order, kind)
                 VALUES (?, ?, ?, ?, ?, ?)`,
              )
              .bind(dish.name, dish.description, dish.photo, dish.active, order, dish.kind),
      ),
    ])
  } catch (error) {
    // The table checks catch a booking that arrived while this was saving.
    if (!String(error).includes('constraint failed')) throw error
    return c.json({ error: 'Someone just booked one of those dishes. Refresh the page and try again.' }, 409)
  }
  return c.json({ ok: true })
})
