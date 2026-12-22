import { Hono } from 'hono'
import { alertKinds, MIN_PASSWORD } from '../../../shared/owner.ts'
import { startSession, type OwnerEnv } from '../lib/auth.ts'
import { isCount, isObject, isPhoto, readText } from '../lib/input.ts'
import { isOverLimit } from '../lib/limit-tries.ts'
import { checkPassword, hashPassword } from '../lib/password.ts'

export const settingsRoutes = new Hono<OwnerEnv>()

settingsRoutes.get('/', async (c) =>
  c.json(
    await c.env.DB.prepare(
      `SELECT business_name, instagram, logo_url, payid, payid_name, pickup_address, delivery_info, reply_hours,
         alert_requests, alert_payments, alert_orders,
         (SELECT email FROM owner_users WHERE id = ?) AS email
       FROM settings WHERE id = 1`,
    )
      .bind(c.get('ownerId'))
      .first(),
  ),
)

settingsRoutes.post('/', async (c) => {
  const body: unknown = await c.req.json().catch(() => null)
  if (!isObject(body)) return c.json({ error: 'The settings could not be read.' }, 400)
  const businessName = readText(body, 'business_name')
  const instagram = readText(body, 'instagram')?.replace(/^@/, '')
  const logo = body.logo_url ?? null
  const alerts = alertKinds.map(({ id }) => body[id])
  const payid = readText(body, 'payid')
  const payidName = readText(body, 'payid_name')
  const address = readText(body, 'pickup_address')
  const delivery = readText(body, 'delivery_info')
  const hours = body.reply_hours
  if (!businessName) return c.json({ error: 'Enter your business name.' }, 400)
  if (!instagram || !/^[\w.]{1,30}$/.test(instagram))
    return c.json({ error: 'Enter your Instagram name, like @madeby.ojeh.' }, 400)
  if (logo !== null && !isPhoto(logo)) return c.json({ error: 'Upload the logo again.' }, 400)
  if (!alerts.every((on) => typeof on === 'boolean'))
    return c.json({ error: 'Choose which alerts you want.' }, 400)
  if (!payid || !payidName) return c.json({ error: 'Enter your PayID and the name it shows.' }, 400)
  if (address === null || delivery === null) return c.json({ error: 'One of your answers is too long.' }, 400)
  if (hours !== null && (!isCount(hours, 168) || !hours))
    return c.json({ error: 'Enter your reply time from 1 to 168 hours.' }, 400)

  await c.env.DB.prepare(
    `UPDATE settings SET business_name = ?, instagram = ?, logo_url = ?,
       alert_requests = ?, alert_payments = ?, alert_orders = ?, payid = ?, payid_name = ?, pickup_address = ?, delivery_info = ?, reply_hours = ?
     WHERE id = 1`,
  )
    .bind(businessName, instagram, logo, ...alerts.map(Number), payid, payidName, address || null, delivery || null, hours)
    .run()
  return c.json({ ok: true })
})

settingsRoutes.post('/password', async (c) => {
  const db = c.env.DB
  const ownerId = c.get('ownerId')
  if (await isOverLimit(db, `password:${ownerId}`, 5, 15 * 60))
    return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429)

  const body: unknown = await c.req.json().catch(() => null)
  const { current, next } = isObject(body) ? body : {}
  if (typeof current !== 'string' || typeof next !== 'string' || current.length > 200 || next.length > 200)
    return c.json({ error: 'Enter your current and new password.' }, 400)
  if (next.length < MIN_PASSWORD)
    return c.json({ error: `Use at least ${MIN_PASSWORD} characters for the new password.` }, 400)

  const owner = await db
    .prepare('SELECT password_hash FROM owner_users WHERE id = ?')
    .bind(ownerId)
    .first<{ password_hash: string }>()
  if (!owner || !(await checkPassword(current, owner.password_hash)))
    return c.json({ error: 'Your current password is not right.' }, 400)

  // Signs out every other device, then keeps this one signed in.
  await db.batch([
    db.prepare('UPDATE owner_users SET password_hash = ? WHERE id = ?').bind(await hashPassword(next), ownerId),
    db.prepare('DELETE FROM sessions WHERE owner_id = ?').bind(ownerId),
  ])
  await startSession(c, ownerId)
  return c.json({ ok: true })
})
