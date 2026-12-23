import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, melbourneDate } from '../../shared/melbourne.ts'
import { createApi, OWNER, PHONE } from './helpers.ts'

const open = async () => {
  const api = createApi()
  await api.signIn()
  const setStatus = (table: 'bookings' | 'orders', id: number, status: string, day: string) =>
    api.sqlite
      .prepare(`UPDATE ${table} SET status = ?, ${table === 'orders' ? 'pickup_day' : 'event_date'} = ? WHERE id = ?`)
      .run(status, day, id)
  return { api, setStatus }
}

const loadMenu = async (api: ReturnType<typeof createApi>) => (await api.get('/admin/menu')).data

test('the new owner routes need a login', async () => {
  const api = createApi()
  for (const path of ['today', 'calendar', 'customers', 'menu', 'settings'])
    assert.equal((await api.get(`/admin/${path}`)).status, 401, path)
  assert.equal((await api.post('/admin/menu')).status, 401)
  assert.equal((await api.post('/admin/settings/password')).status, 401)
})

test('the Today board shows the next event, payments to check and this month', async () => {
  const { api, setStatus } = await open()
  const today = melbourneDate(Date.now())
  setStatus('bookings', 2, 'booked', today)
  const { data } = await api.get('/admin/today')
  assert.equal(data.next.ref, 'MBO-1043')
  assert.deepEqual(data.next.prep, [])
  assert.deepEqual(data.drops.map((order: { ref: string }) => order.ref), ['MBO-1042'])
  assert.equal(data.months.length, 6)
  assert.deepEqual(data.months.at(-1), {
    month: today.slice(0, 7),
    catering_cents: 140000,
    events: 1,
    guests: 40,
    drop_cents: 0,
    orders: 0,
  })

  setStatus('bookings', 2, 'booked', addDays(today, -1))
  assert.equal((await api.get('/admin/today')).data.next, null, 'a past event is not next')
})

test('the calendar shows one month without closed bookings', async () => {
  const { api, setStatus } = await open()
  const refs = async (month: string) =>
    (await api.get(`/admin/calendar?month=${month}`)).data.bookings.map((booking: { ref: string }) => booking.ref)
  assert.deepEqual(await refs('2030-01'), ['MBO-1041', 'MBO-1043'])
  assert.deepEqual(await refs('2030-02'), [])
  setStatus('bookings', 1, 'declined', '2030-01-12')
  assert.deepEqual(await refs('2030-01'), ['MBO-1043'])
  setStatus('orders', 1, 'paid', '2030-01-11')
  assert.deepEqual((await api.get('/admin/calendar?month=2030-01')).data.pickups, [
    { day: '2030-01-11', week_id: 1, orders: 1 },
    { day: '2030-01-12', week_id: 1, orders: 0 },
  ])
  assert.equal((await api.get('/admin/calendar?month=2030-13')).status, 400)
  const { data } = await api.get('/admin/calendar')
  const thisMonth = data.today.slice(0, 7)
  assert.deepEqual(data.months, [thisMonth, '2030-01'], 'leaves out later months with nothing planned')
  api.sqlite.exec("UPDATE bookings SET created_at = datetime('now', '-70 days')")
  const { months } = (await api.get('/admin/calendar')).data
  assert.equal(months.at(-2), thisMonth)
  assert.ok(months.length > 3, 'starts at the first booking or order')
})

test('customers show only confirmed bookings and orders', async () => {
  const { api, setStatus } = await open()
  const find = async (q: string) => (await api.get(`/admin/customers?q=${encodeURIComponent(q)}`)).data.customers
  assert.equal((await find('')).length, 2)
  assert.equal((await find(PHONE))[0].total_cents, 0)
  setStatus('bookings', 2, 'completed', '2030-01-19')
  const [customer, ...others] = await find(PHONE)
  assert.equal(others.length, 0)
  assert.deepEqual([customer.bookings, customer.orders, customer.total_cents, customer.last_day], [1, 0, 140000, '2030-01-19'])
  assert.equal((await find('%')).length, 0)
})

test('prep jobs can be ticked and unticked only on a booked event', async () => {
  const { api, setStatus } = await open()
  const tick = (body: unknown) => api.post('/admin/bookings/MBO-1043/prep', body)
  assert.equal((await tick({ step: 'pack', done: true })).status, 409)
  setStatus('bookings', 2, 'booked', '2030-01-19')
  assert.equal((await tick({ step: 'other', done: true })).status, 400)
  await tick({ step: 'pack', done: true })
  assert.equal((await tick({ step: 'pack', done: true })).status, 200)
  assert.deepEqual((await api.get('/admin/bookings/MBO-1043')).data.prep, ['pack'])
  await tick({ step: 'pack', done: false })
  assert.deepEqual((await api.get('/admin/bookings/MBO-1043')).data.prep, [])
})

test('saving the menu changes the site but not old bookings', async () => {
  const { api } = await open()
  const menu = await loadMenu(api)
  menu.deposit_percent = 30
  menu.lead_time_days = 7
  menu.tiers[1].price_per_head_cents = 3600
  assert.equal((await api.post('/admin/menu', menu)).status, 200)
  await api.post('/admin/dishes/website', { ids: [2], active: false })
  await api.post('/admin/dishes/1', { kind: 'main', item_name: 'Sample main' })
  const { id } = (await api.post('/admin/dishes', { kind: 'side', item_name: 'New side' })).data
  assert.equal((await api.get('/menu')).data.dishes.length, 6, 'a new dish waits in the list')
  assert.equal((await api.post('/admin/dishes/website', { ids: [id], active: true })).status, 200)

  const { data } = await api.get('/menu')
  assert.equal(data.deposit_percent, 30)
  assert.equal(data.lead_time_days, 7)
  assert.equal(data.tiers[1].price_per_head_cents, 3600)
  assert.deepEqual(
    data.dishes.map((dish: { name: string }) => dish.name),
    ['Sample main', '[Main 3]', '[Side 1]', '[Side 2]', '[Side 3]', '[Side 4]', 'New side'],
  )
  const booking = (await api.get('/admin/bookings/MBO-1041')).data
  assert.equal(booking.total_cents, 140000)
  assert.equal(booking.dishes[0].name, '[Main 1]')
})

test('a wrong menu is refused', async () => {
  const { api } = await open()
  const refused = async (change: (menu: Awaited<ReturnType<typeof loadMenu>>) => void, status = 400) => {
    const menu = await loadMenu(api)
    change(menu)
    assert.equal((await api.post('/admin/menu', menu)).status, status)
  }
  await refused((menu) => (menu.deposit_percent = 0))
  await refused((menu) => (menu.lead_time_days = -1))
  await refused((menu) => (menu.tiers[0].price_per_head_cents = 0))
  await refused((menu) => (menu.tiers[0].mains_allowed = 0))
  await refused((menu) => menu.tiers.pop(), 409)
})

test('the menu list adds, shows and deletes dishes', async () => {
  const { api } = await open()
  const dish = { kind: 'main', item_name: 'Sample dish', drop_price_cents: 1500, drop_unit: '5 serves' }
  assert.equal((await createApi().post('/admin/dishes', dish)).status, 401)
  const { id } = (await api.post('/admin/dishes', dish)).data
  const saved = (await api.get('/admin/dishes')).data.dishes.find((other: { id: number }) => other.id === id)
  assert.equal(saved.active, 0)
  assert.equal(saved.drop_price_cents, 1500)
  assert.equal(saved.drop_unit, '5 serves')

  assert.equal((await api.post('/admin/dishes', { ...dish, item_name: ' ' })).status, 400)
  assert.equal((await api.post('/admin/dishes', { ...dish, kind: 'dessert' })).status, 400)
  assert.equal((await api.post('/admin/dishes', { ...dish, drop_price_cents: 0 })).status, 400)
  assert.equal((await api.post('/admin/dishes', { ...dish, drop_unit: 'x'.repeat(31) })).status, 400)
  assert.equal((await api.post('/admin/dishes/99', dish)).status, 404)
  assert.equal((await api.post('/admin/dishes/1', { ...dish, kind: 'side' })).status, 409, 'it is in a booking')
  assert.equal((await api.post(`/admin/dishes/${id}`, { ...dish, kind: 'side' })).status, 200)

  const show = (ids: number[], active: boolean) => api.post('/admin/dishes/website', { ids, active })
  assert.equal((await show([], true)).status, 400)
  assert.equal((await show([99], true)).status, 404)
  assert.equal((await show([1, 2, 3], false)).status, 200, 'the last main can go too')

  await show([1], true)
  for (const dishId of [1, 2]) {
    assert.equal((await api.post(`/admin/dishes/${dishId}/delete`)).status, 200)
    assert.equal((await api.post(`/admin/dishes/${dishId}/delete`)).status, 404)
    assert.equal((await show([dishId], true)).status, 404)
  }
  const names = (dishes: { name: string }[]) => dishes.map((other) => other.name)
  assert.ok(!names((await api.get('/admin/dishes')).data.dishes).includes('[Main 1]'))
  assert.ok(!names((await api.get('/menu')).data.dishes).includes('[Main 1]'))
  assert.ok(names((await api.get('/admin/bookings/MBO-1041')).data.dishes).includes('[Main 1]'), 'the booking keeps it')
  assert.equal(api.sqlite.prepare('SELECT 1 FROM catering_dishes WHERE id = 2').get(), undefined)
})

const business = {
  business_name: 'Sample Kitchen',
  instagram: 'sample.kitchen',
  logo_url: null,
  alert_requests: true,
  alert_payments: false,
  alert_orders: false,
}

test('settings reach customers, and the address only after they are booked', async () => {
  const { api, setStatus } = await open()
  const settings = {
    ...business,
    payid: '[04xx xxx xxx]',
    payid_name: 'Sample name',
    pickup_address: '1 Sample St',
    delivery_info: 'Sample fee',
    reply_hours: 24,
  }
  assert.equal((await api.post('/admin/settings', { ...settings, reply_hours: 0 })).status, 400)
  assert.equal((await api.post('/admin/settings', { ...settings, payid: '' })).status, 400)
  assert.equal((await api.post('/admin/settings', settings)).status, 200)
  assert.deepEqual((await api.get('/admin/settings')).data, {
    ...settings,
    alert_requests: 1,
    alert_payments: 0,
    alert_orders: 0,
    email: OWNER.email,
  })

  const { data: menu } = await api.get('/menu')
  assert.equal(menu.delivery_info, 'Sample fee')
  assert.equal(menu.reply_hours, 24)
  assert.equal('pickup_address' in menu, false)

  const lookup = async () => (await api.post('/bookings/MBO-1043/lookup', { phone: PHONE })).data
  assert.equal((await lookup()).pickup_address, null)
  setStatus('bookings', 2, 'booked', '2030-01-19')
  assert.equal((await lookup()).pickup_address, '1 Sample St')
})

test('a new password needs the old one and signs out other devices', async () => {
  const { api } = await open()
  const next = 'another-sample-password'
  const change = (body: unknown) => api.post('/admin/settings/password', body)
  assert.equal((await change({ current: 'wrong-password', next })).status, 400)
  assert.equal((await change({ current: OWNER.password, next: 'short' })).status, 400)
  assert.equal((await change({ current: OWNER.password, next })).status, 200)
  assert.equal((await api.get('/admin/settings')).status, 401, 'the old session ended')
  assert.equal((await api.signIn()).status, 401, 'the old password stopped working')
  assert.equal((await api.post('/admin/login', { email: OWNER.email, password: next })).status, 200)
})

test('the site shows the saved name, Instagram and logo', async () => {
  const { api } = await open()
  assert.deepEqual((await api.get('/site')).data, {
    business_name: 'Made by Ojeh',
    instagram: 'madeby.ojeh',
    logo_url: null,
  })
  const save = (changes: object) =>
    api.post('/admin/settings', { ...business, payid: 'x', payid_name: 'x', reply_hours: null, ...changes })
  assert.equal((await save({ business_name: '' })).status, 400)
  assert.equal((await save({ instagram: 'not a name' })).status, 400)
  assert.equal((await save({ logo_url: 'https://example.com/logo.jpg' })).status, 400)
  assert.equal((await save({ alert_orders: undefined })).status, 400)
  const logo_url = `/api/photos/${'a'.repeat(32)}`
  assert.equal((await save({ instagram: '@sample.kitchen', logo_url })).status, 200)
  assert.deepEqual((await api.get('/site')).data, {
    business_name: 'Sample Kitchen',
    instagram: 'sample.kitchen',
    logo_url,
  })
})

test('an alert that is off is saved as read', async () => {
  const { api } = await open()
  const pay = async (receipt_no: string) => {
    api.sqlite.exec("UPDATE bookings SET status = 'quoted' WHERE id = 2; DELETE FROM payments; DELETE FROM notifications")
    assert.equal((await api.pay('/bookings/MBO-1043', { phone: PHONE, receipt_no })).status, 200)
    return api.sqlite.prepare('SELECT read_at IS NOT NULL AS is_read FROM notifications').get()?.is_read
  }
  assert.equal(await pay('8XK2 29QA'), 0)
  api.sqlite.exec('UPDATE settings SET alert_payments = 0')
  assert.equal(await pay('8XK2 29QB'), 1)
})
