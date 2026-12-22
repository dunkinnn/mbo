import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'

export const seconds = () => Math.floor(Date.now() / 1000)

export const visitorKey = (c: Context, name: string) =>
  `${name}:${c.req.header('cf-connecting-ip') ?? 'local'}`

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
