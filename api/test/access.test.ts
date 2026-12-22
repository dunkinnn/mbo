import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderMoves, type OrderStatus } from '../../shared/status.ts'
import { OWNER, PHONE, createApi } from './helpers.ts'

test('owner routes need a login', async () => {
  const api = createApi()
  assert.equal((await api.get('/admin/bookings')).status, 401)
  assert.equal((await api.get('/admin/bookings/MBO-1043')).status, 401)
  for (const path of ['bookings/MBO-1041/quote', 'bookings/MBO-1041/cancel', 'payments/1/confirm'])
    assert.equal((await api.post(`/admin/${path}`)).status, 401)
})

test('signing out ends the session', async () => {
  const api = createApi()
  const res = await api.signIn()
  assert.equal(res.status, 200)
  assert.match(res.headers.get('set-cookie') ?? '', /HttpOnly.*Secure.*SameSite=Strict/)
  assert.equal((await api.get('/admin/bookings')).status, 200)
  await api.post('/admin/logout')
  assert.equal((await api.get('/admin/bookings')).status, 401)
})

test('an expired session is refused', async () => {
  const api = createApi()
  await api.signIn()
  api.sqlite.exec('UPDATE sessions SET expires_at = 1')
  assert.equal((await api.get('/admin/bookings')).status, 401)
})

test('another website cannot send owner actions', async () => {
  const api = createApi()
  await api.signIn()
  const res = await api.post('/admin/bookings/MBO-1041/cancel', { reason: 'x' }, { origin: 'https://example.com' })
  assert.equal(res.status, 403)
})

test('login locks after 5 wrong passwords', async () => {
  const api = createApi()
  for (let i = 0; i < 5; i++)
    assert.equal((await api.post('/admin/login', { ...OWNER, password: 'wrong' })).status, 401)
  assert.equal((await api.signIn()).status, 429)
  api.sqlite.exec('UPDATE attempts SET reset_at = 1')
  assert.equal((await api.signIn()).status, 200)
})

test('lookups stop after 10 tries in a minute', async () => {
  const api = createApi()
  for (let i = 0; i < 10; i++)
    assert.equal((await api.post('/bookings/MBO-1043/lookup', { phone: '0400000000' })).status, 404)
  assert.equal((await api.post('/bookings/MBO-1043/lookup', { phone: PHONE })).status, 429)
})

for (const from of Object.keys(orderMoves) as OrderStatus[])
  test(`drop payment from ${from} is ${from === 'awaiting_payment' ? 'allowed' : 'refused'}`, async () => {
    const api = createApi()
    api.sqlite.exec("UPDATE customers SET phone = '0491570156' WHERE id = 1; DELETE FROM payments")
    api.sqlite.prepare("UPDATE orders SET status = ? WHERE ref = 'MBO-1042'").run(from)
    const res = await api.post('/orders/MBO-1042/payment', { phone: '0491570156', receipt_no: '7AB1 22CD' })
    assert.equal(res.status, from === 'awaiting_payment' ? 200 : 409)
  })
