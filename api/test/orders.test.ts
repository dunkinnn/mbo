import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderMoves, type OrderStatus } from '../../shared/status.ts'
import { cancelUnpaidOrders } from '../src/lib/unpaid-orders.ts'
import { createApi } from './helpers.ts'

const statuses = Object.keys(orderMoves) as OrderStatus[]
const reason = { reason: 'Sample reason' }
const phone = '0491570156'

const setStatus = async (status: OrderStatus) => {
  const api = createApi()
  await api.signIn()
  api.sqlite.exec(`UPDATE customers SET phone = '${phone}' WHERE id = 1; DELETE FROM notifications`)
  api.sqlite.prepare("UPDATE orders SET status = ? WHERE ref = 'MBO-1042'").run(status)
  return api
}

const held = (api: ReturnType<typeof createApi>) => ({
  ...api.sqlite
    .prepare('SELECT i.held, w.orders_held FROM drop_items i JOIN drop_weeks w ON w.id = i.drop_week_id WHERE i.id = 1')
    .get(),
})

// Each action with the only statuses it may start from.
const actions: [string, string, unknown, OrderStatus, OrderStatus[]][] = [
  ['picked up', '/admin/orders/MBO-1042/picked-up', {}, 'picked_up', ['paid']],
  ['cancel', '/admin/orders/MBO-1042/cancel', {}, 'cancelled', ['awaiting_payment', 'payment_submitted', 'paid']],
  ['confirm payment', '/admin/payments/1/confirm', {}, 'paid', ['payment_submitted']],
  ['reject payment', '/admin/payments/1/reject', reason, 'awaiting_payment', ['payment_submitted']],
]

for (const [name, path, body, to, allowed] of actions)
  for (const from of statuses)
    test(`order ${name} from ${from} is ${allowed.includes(from) ? 'allowed' : 'refused'}`, async () => {
      const api = await setStatus(from)
      const res = await api.post(path, body)
      const ok = allowed.includes(from)
      assert.equal(res.status, ok ? 200 : 409)
      assert.equal((await api.get('/admin/orders/MBO-1042')).data.status, ok ? to : from)
      assert.deepEqual(held(api), ok && to === 'cancelled' ? { held: 0, orders_held: 0 } : { held: 2, orders_held: 1 })
      const alerts = api.sqlite.prepare('SELECT COUNT(*) AS count FROM notifications').get()
      assert.equal(alerts?.count, ok ? 1 : 0)
    })

test('a rejected payment gets a new 2 hours and shows the reason', async () => {
  const api = await setStatus('payment_submitted')
  api.sqlite.exec("UPDATE orders SET created_at = '2020-01-01 00:00:00'; UPDATE status_history SET at = '2020-01-01 00:00:00'")
  await api.post('/admin/payments/1/reject', reason)
  const status = async () => (await api.post('/orders/MBO-1042/lookup', { phone })).data
  assert.equal((await status()).reject_reason, 'Sample reason')

  const run = (hours: number) => cancelUnpaidOrders(api.env.DB as never, new Date(Date.now() + hours * 3_600_000))
  await run(1.9)
  assert.equal((await status()).status, 'awaiting_payment')
  await run(2.1)
  assert.equal((await status()).status, 'cancelled')
  assert.deepEqual(held(api), { held: 0, orders_held: 0 })
})

test('the cut-off cancels unpaid orders, but not one rejected after it', async () => {
  const api = await setStatus('awaiting_payment')
  api.sqlite.exec("UPDATE drop_weeks SET cutoff_at = '2025-01-01T09:00:00Z'")
  const setHeld = (at: string) =>
    api.sqlite.exec(`DELETE FROM status_history; UPDATE orders SET created_at = '${at}', status = 'awaiting_payment'`)
  const statusAt = async (now: string) => {
    await cancelUnpaidOrders(api.env.DB as never, new Date(now))
    return (await api.get('/admin/orders/MBO-1042')).data.status
  }
  setHeld('2025-01-01 10:00:00')
  assert.equal(await statusAt('2025-01-01T11:00:00Z'), 'awaiting_payment')
  setHeld('2025-01-01 08:30:00')
  assert.equal(await statusAt('2025-01-01T09:01:00Z'), 'cancelled')
})

test('the orders page shows one week with its food and payment', async () => {
  const api = createApi()
  await api.signIn()
  const { data } = await api.get('/admin/orders')
  assert.equal(data.week.id, 1)
  assert.deepEqual(data.orders[0].lines, [{ name: '[Drop item 1]', qty: 2, price_cents: 1500 }])
  assert.equal(data.orders[0].payment.receipt_no, '8XK2 29QA')
  assert.equal((await api.get('/admin/orders?week=99')).status, 404)
})

test('the orders page compares a week with the one before it', async () => {
  const api = await setStatus('paid')
  assert.deepEqual((await api.get('/admin/orders')).data.before, { orders: 0, paid_cents: 0 })
  const { id } = (await api.post('/admin/drop-weeks')).data
  await api.post(`/admin/drop-weeks/${id}/publish`)
  const { data } = await api.get('/admin/orders')
  assert.equal(data.week.id, id)
  assert.deepEqual(data.before, { orders: 1, paid_cents: 3000 })
})

test('a new order adds an alert', async () => {
  const api = createApi()
  const { data } = await api.post('/orders', {
    lines: [{ item_id: 1, qty: 1 }],
    pickup_day: '2030-01-11',
    name: 'Sample C.',
    phone,
  })
  await api.signIn()
  const alerts = (await api.get('/admin/notifications')).data.notifications
  assert.equal(alerts[0].order_ref, data.ref)
  assert.equal(alerts[0].is_read, 0)
})
