import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, melbourneDate } from '../../shared/melbourne.ts'
import { bookingMoves, type BookingStatus } from '../../shared/status.ts'
import { PHONE, createApi } from './helpers.ts'

const statuses = Object.keys(bookingMoves) as BookingStatus[]
const quote = { dishes: [1, 4], price_per_head_cents: 3500, deposit_cents: 42000 }
const reason = { reason: 'Sample reason' }

const newBooking = {
  guests: 40,
  mains: [1, 2],
  sides: [4],
  occasion: 'Party',
  event_date: '2030-02-02',
  serve_time: '18:00',
  method: 'pickup',
  name: 'Sample C.',
  phone: PHONE,
  email: 'sample.c@example.com',
  total_cents: 1,
}

const setStatus = async (status: BookingStatus) => {
  const api = createApi()
  await api.signIn()
  api.sqlite.prepare("UPDATE bookings SET status = ? WHERE ref = 'MBO-1043'").run(status)
  api.sqlite.exec(
    `INSERT INTO payments (id, kind, booking_id, amount_cents, reference, receipt_no)
     VALUES (50, 'deposit', 2, 42000, 'MBO-1043', '7AB1 22CD')`,
  )
  return api
}

// Each action with the only statuses it may start from.
const actions: [string, string, unknown, BookingStatus, BookingStatus[]][] = [
  ['quote', '/admin/bookings/MBO-1043/quote', quote, 'quoted', ['requested']],
  ['decline', '/admin/bookings/MBO-1043/decline', reason, 'declined', ['requested']],
  [
    'cancel',
    '/admin/bookings/MBO-1043/cancel',
    reason,
    'cancelled',
    ['requested', 'quoted', 'payment_submitted', 'booked'],
  ],
  ['complete', '/admin/bookings/MBO-1043/complete', {}, 'completed', ['booked']],
  ['confirm payment', '/admin/payments/50/confirm', {}, 'booked', ['payment_submitted']],
  ['reject payment', '/admin/payments/50/reject', reason, 'quoted', ['payment_submitted']],
]

for (const [name, path, body, to, allowed] of actions)
  for (const from of statuses)
    test(`${name} from ${from} is ${allowed.includes(from) ? 'allowed' : 'refused'}`, async () => {
      const api = await setStatus(from)
      const res = await api.post(path, body)
      const saved = api.sqlite.prepare("SELECT status FROM bookings WHERE ref = 'MBO-1043'").get()
      const alerts = api.sqlite.prepare('SELECT COUNT(*) AS count FROM notifications WHERE booking_id = 2').get()
      const ok = allowed.includes(from)
      assert.equal(res.status, ok ? 200 : 409)
      assert.equal(saved?.status, ok ? to : from)
      assert.equal(alerts?.count, ok ? 1 : 0)
    })

for (const from of statuses)
  test(`customer payment from ${from} is ${from === 'quoted' ? 'allowed' : 'refused'}`, async () => {
    const api = createApi()
    api.sqlite.prepare("UPDATE bookings SET status = ? WHERE ref = 'MBO-1043'").run(from)
    const res = await api.pay('/bookings/MBO-1043', { phone: PHONE, receipt_no: '7AB1 22CD' })
    assert.equal(res.status, from === 'quoted' ? 200 : 409)
  })

test('a booking goes from request to completed', async () => {
  const api = createApi()
  const { data, status } = await api.post('/bookings', newBooking)
  assert.equal(status, 201)
  assert.equal(data.total_cents, 140000, 'the server works out the total itself')

  await api.signIn()
  const path = `/admin/bookings/${data.ref}`
  assert.equal((await api.post(`${path}/quote`, { ...quote, dishes: [2, 5, 6], price_per_head_cents: 3400 })).status, 200)

  const pay = (receipt_no: string) => api.pay(`/bookings/${data.ref}`, { phone: PHONE, receipt_no })
  assert.equal((await pay('7AB1 22CD')).status, 200)
  assert.equal((await pay('7AB1 22CD')).status, 409, 'only one payment waits at a time')

  const first = (await api.get(path)).data
  assert.equal(first.total_cents, 136000)
  assert.deepEqual(first.dishes.map((dish: { id: number }) => dish.id), [2, 5, 6])
  await api.post(`/admin/payments/${first.payments[0].id}/reject`, reason)

  assert.equal((await pay('9ZZ9 11AA')).status, 200)
  const second = (await api.get(path)).data
  assert.equal(second.payments.length, 2)
  assert.equal((await api.post(`/admin/payments/${first.payments[0].id}/confirm`)).status, 409)
  assert.equal((await api.post(`/admin/payments/${second.payments[0].id}/confirm`)).status, 200)
  assert.equal((await api.post(`${path}/complete`)).status, 200)
  assert.equal((await api.get(path)).data.status, 'completed')
})

test('a receipt number is confirmed only once', async () => {
  const api = await setStatus('payment_submitted')
  api.sqlite.exec("UPDATE payments SET status = 'confirmed', receipt_no = '7AB1 22CD' WHERE order_id = 1")
  assert.equal((await api.post('/admin/payments/50/confirm')).status, 409)
  assert.equal((await api.get('/admin/bookings/MBO-1043')).data.status, 'payment_submitted')
})

test('a quote needs real dishes, a price and a deposit within the total', async () => {
  const api = await setStatus('requested')
  for (const wrong of [
    { dishes: [1] },
    { dishes: [1, 99] },
    { price_per_head_cents: 0 },
    { deposit_cents: 0 },
    { deposit_cents: 140001 },
  ])
    assert.equal((await api.post('/admin/bookings/MBO-1043/quote', { ...quote, ...wrong })).status, 400)
})

test('the list filters by status and searches names and numbers', async () => {
  const api = createApi()
  await api.signIn()
  const refs = async (query: string) =>
    (await api.get(`/admin/bookings${query}`)).data.bookings.map((row: { ref: string }) => row.ref)
  assert.deepEqual(await refs(''), ['MBO-1043', 'MBO-1041'])
  assert.deepEqual(await refs('?status=requested'), ['MBO-1041'])
  assert.deepEqual(await refs('?q=1043'), ['MBO-1043'])
  assert.deepEqual(await refs('?q=sample%20a'), ['MBO-1041'])
  assert.deepEqual(await refs('?q=%25'), [])
})

test('the owner can add a booking for any later day, with extra dishes', async () => {
  const api = createApi()
  assert.equal((await api.post('/admin/bookings', newBooking)).status, 401)
  await api.signIn()
  api.sqlite.exec('UPDATE settings SET lead_time_days = 7')
  const tomorrow = addDays(melbourneDate(Date.now()), 1)
  const body = { ...newBooking, event_date: tomorrow, mains: [1, 2, 3] }
  assert.equal((await api.post('/bookings', body)).status, 400)

  const { status, data } = await api.post('/admin/bookings', body)
  assert.equal(status, 201)
  assert.equal(data.total_cents, 140000)
  assert.equal((await api.get(`/admin/bookings/${data.ref}`)).data.status, 'requested')
  const history = api.sqlite.prepare('SELECT actor FROM status_history ORDER BY id DESC LIMIT 1').get()
  assert.equal(history?.actor, 'owner')
  const alert = api.sqlite.prepare('SELECT read_at FROM notifications ORDER BY id DESC LIMIT 1').get()
  assert.notEqual(alert?.read_at, null)
  const yesterday = addDays(tomorrow, -2)
  assert.equal((await api.post('/admin/bookings', { ...body, event_date: yesterday })).status, 400)
})
