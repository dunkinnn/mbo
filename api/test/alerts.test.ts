import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addReminders } from '../src/lib/reminders.ts'
import { createApi } from './helpers.ts'

const remind = async (setup: string, ...times: string[]) => {
  const api = createApi()
  // The seed has a booking waiting for its deposit, so only the deposit test keeps it.
  if (!setup.includes('quoted')) api.sqlite.exec("UPDATE bookings SET status = 'cancelled' WHERE id = 2")
  api.sqlite.exec(`DELETE FROM notifications; ${setup}`)
  for (const time of times) await addReminders(api.env.DB as never, new Date(time))
  return api.sqlite.prepare('SELECT kind, body FROM notifications ORDER BY id').all().map((row) => ({ ...row }))
}

test('an event the next day gets one reminder', async () => {
  const booked = "UPDATE bookings SET status = 'booked' WHERE id = 1; UPDATE drop_weeks SET status = 'draft'"
  assert.deepEqual(await remind(booked, '2030-01-10T12:59:00Z'), [])
  assert.deepEqual(await remind(booked, '2030-01-10T13:00:00Z', '2030-01-10T14:00:00Z'), [
    { kind: 'event_tomorrow', body: 'MBO-1041: event tomorrow at 18:00, 40 guests' },
  ])
})

test('paid pickups the next day and the cut-off get one reminder each', async () => {
  assert.deepEqual(
    await remind("UPDATE orders SET status = 'paid'", '2030-01-09T14:00:00Z', '2030-01-09T15:00:00Z'),
    [
      { kind: 'pickup_tomorrow', body: 'Weekly drop pickup tomorrow, paid orders: 1' },
      { kind: 'drop_closed', body: 'Weekly drop pre-orders closed, paid orders: 1, payments to check: 0' },
    ],
  )
})

test('an unpaid deposit gets one reminder after 48 hours', async () => {
  const quoted = "UPDATE status_history SET at = '2029-01-01 00:00:00' WHERE to_status = 'quoted'"
  assert.deepEqual(await remind(quoted, '2029-01-02T23:59:00Z'), [])
  assert.deepEqual(await remind(quoted, '2029-01-03T00:00:00Z', '2029-01-04T00:00:00Z'), [
    { kind: 'deposit_unpaid', body: 'MBO-1043: deposit not paid after 48 hours' },
  ])
})

test('alerts can be read one at a time or all together', async () => {
  const api = createApi()
  assert.equal((await api.get('/admin/notifications')).status, 401)
  await api.signIn()
  const counts = async () => (await api.get('/admin/counts')).data
  assert.deepEqual(await counts(), { bookings: 1, orders: 1, notifications: 2 })
  await api.post('/admin/notifications/read', { id: 1 })
  assert.equal((await counts()).notifications, 1)
  await api.post('/admin/notifications/read')
  assert.equal((await counts()).notifications, 0)
})
