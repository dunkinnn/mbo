import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { createMiddleware } from 'hono/factory'
import { seconds } from './limit-tries.ts'
import { randomHex, sha256 } from './password.ts'

export type OwnerEnv = { Bindings: Env; Variables: { ownerId: number } }

// Other addresses that may use the API, since the live site shares its address.
export const webOrigins = ['http://localhost:5173']

const COOKIE = 'mbo_session'
const SESSION_SECONDS = 7 * 24 * 60 * 60
const cookieOptions = { path: '/api/admin', httpOnly: true, secure: true, sameSite: 'Strict' } as const

export const startSession = async (c: Context<OwnerEnv>, ownerId: number) => {
  const token = randomHex(32)
  await c.env.DB.prepare('INSERT INTO sessions (token_hash, owner_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), ownerId, seconds() + SESSION_SECONDS)
    .run()
  setCookie(c, COOKIE, token, { ...cookieOptions, maxAge: SESSION_SECONDS })
}

export const endSession = async (c: Context<OwnerEnv>) => {
  const token = getCookie(c, COOKIE)
  if (token) await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run()
  deleteCookie(c, COOKIE, cookieOptions)
}

// Stops other websites from sending actions with the owner's login.
export const checkOrigin = createMiddleware<OwnerEnv>(async (c, next) => {
  const allowed = [new URL(c.req.url).origin, ...webOrigins]
  if (c.req.method !== 'GET' && !allowed.includes(c.req.header('origin') ?? ''))
    return c.json({ error: 'This request is not allowed.' }, 403)
  await next()
})

export const requireOwner = createMiddleware<OwnerEnv>(async (c, next) => {
  const token = getCookie(c, COOKIE)
  const session =
    token &&
    (await c.env.DB.prepare('SELECT owner_id FROM sessions WHERE token_hash = ? AND expires_at > ?')
      .bind(await sha256(token), seconds())
      .first<{ owner_id: number }>())
  if (!session) return c.json({ error: 'Please sign in again.' }, 401)
  c.set('ownerId', session.owner_id)
  await next()
})

export const deleteExpired = (db: D1Database) =>
  db.batch([
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(seconds()),
    db.prepare('DELETE FROM attempts WHERE reset_at <= ?').bind(seconds()),
  ])
