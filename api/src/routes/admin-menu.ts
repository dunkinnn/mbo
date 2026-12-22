import { Hono } from 'hono'
import type { OwnerEnv } from '../lib/auth.ts'
import { isCount, isObject } from '../lib/input.ts'
import { listDishes } from './admin-dishes.ts'

const parseTier = (tier: unknown) => {
  if (!isObject(tier) || !Number.isInteger(tier.id)) return 'The prices could not be read.'
  const { id, price_per_head_cents: price, mains_allowed: mains, sides_allowed: sides } = tier
  if (!isCount(price, 100_000) || !price) return 'Enter a price for every guest group.'
  if (!isCount(mains, 20) || !mains || !isCount(sides, 20) || !sides)
    return 'Let every guest group pick at least 1 main and 1 side.'
  return { id: id as number, price, mains, sides }
}

// Returns the checked prices and rules, or the message to show when something is wrong.
const parseMenu = (body: unknown) => {
  if (!isObject(body) || !Array.isArray(body.tiers)) return 'The menu could not be read.'
  const { deposit_percent: deposit, lead_time_days: lead } = body
  if (deposit !== null && (!isCount(deposit, 100) || !deposit)) return 'Enter a deposit from 1 to 100 percent.'
  if (lead !== null && !isCount(lead, 365)) return 'Enter how many days ahead people must book.'
  const tiers = body.tiers.map(parseTier)
  const problem = tiers.find((tier) => typeof tier === 'string')
  if (problem) return problem as string
  return { deposit, lead, tiers: tiers.filter((tier) => typeof tier !== 'string') }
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
    listDishes(db),
  ])
  return c.json({ ...settings, tiers: tiers.results, dishes })
})

// Bookings keep the price they were made with, so only new ones use this.
menuRoutes.post('/', async (c) => {
  const db = c.env.DB
  const input = parseMenu(await c.req.json().catch(() => null))
  if (typeof input === 'string') return c.json({ error: input }, 400)

  const tiers = await db.prepare('SELECT id FROM catering_tiers WHERE active = 1').all<{ id: number }>()
  const sameTiers =
    input.tiers.length === tiers.results.length &&
    tiers.results.every(({ id }) => input.tiers.some((tier) => tier.id === id))
  if (!sameTiers) return c.json({ error: 'The menu changed. Refresh the page and try again.' }, 409)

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
  ])
  return c.json({ ok: true })
})
