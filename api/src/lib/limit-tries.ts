import type { Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { createMiddleware } from 'hono/factory'

export const seconds = () => Math.floor(Date.now() / 1000)

// One visitor can own a whole IPv6 block, so only its first half counts.
export const visitorKey = (c: Context, name: string) => {
  const ip = c.req.header('cf-connecting-ip') ?? 'local'
  return `${name}:${ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip}`
}

// Counts this try and returns true when there were too many in the time window.
export const isOverLimit = async (db: D1Database, key: string, max: number, windowSeconds: number) => {
  const now = seconds()
  const row = await db
    .prepare(
      `INSERT INTO attempts (key, count, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN reset_at <= ?3 THEN 1 ELSE count + 1 END,
         reset_at = CASE WHEN reset_at <= ?3 THEN ?2 ELSE reset_at END
       RETURNING count`,
    )
    .bind(key, now + windowSeconds, now)
    .first<{ count: number }>()
  return row!.count > max
}

// Allows 10 tries a minute for each visitor.
export const limitTries = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  if (await isOverLimit(c.env.DB, visitorKey(c, 'customer'), 10, 60))
    return c.json({ error: 'Too many tries. Wait a minute and try again.' }, 429)
  await next()
})

// Allows 20 new bookings and orders an hour, since people on mobile data can share one address.
export const limitNew = createMiddleware<{ Bindings: Env }>(async (c, next) => {
  if (await isOverLimit(c.env.DB, visitorKey(c, 'new'), 20, 60 * 60))
    return c.json({ error: 'Too many requests from your connection. Try again in an hour.' }, 429)
  await next()
})

// Forms without a file never need more than this.
export const limitText = bodyLimit({
  maxSize: 50_000,
  onError: (c) => c.json({ error: 'That is too long to send.' }, 413),
})
