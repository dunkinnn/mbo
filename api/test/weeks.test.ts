import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fromMelbourne, mondayOf, toMelbourne } from '../../shared/melbourne.ts'
import { createApi } from './helpers.ts'

type Item = { id: number | null; name: string; stock: number; [key: string]: unknown }

const open = async (id = 1) => {
  const api = createApi()
  await api.signIn()
  const load = async (week = id) => {
    const { data } = await api.get(`/admin/drop-weeks/${week}`)
    const items = data.items.map((item: Item) => ({
      ...item,
      item_name: item.name,
      item_description: item.description,
    }))
    return { ...data, items }
  }
  return { api, load }
}

test('Melbourne times change with daylight saving', () => {
  assert.equal(fromMelbourne('2030-01-09T22:00'), '2030-01-09T11:00:00Z')
  assert.equal(fromMelbourne('2030-07-10T22:00'), '2030-07-10T12:00:00Z')
  assert.equal(toMelbourne(new Date('2030-07-10T12:00:00Z')), '2030-07-10T22:00')
  assert.equal(mondayOf('2030-01-13'), '2030-01-07')
})

test('saving a week changes what the site shows', async () => {
  const { api, load } = await open()
  const week = await load()
  week.items[0].item_name = 'Sample item'
  week.items[0].price_cents = 2000
  week.items[1].active = 0
  week.items.push({ item_name: 'New item', price_cents: 900, stock: 5, active: 1 })
  assert.equal((await api.post('/admin/drop-weeks/1', week)).status, 200)

  const { drop } = (await api.get('/drops/current')).data
  assert.deepEqual(
    drop.items.map((item: Item) => [item.name, item.price_cents, item.left]),
    [['Sample item', 2000, 23], ['[Drop item 3]', 1500, 0], ['New item', 900, 5]],
  )
  assert.equal(api.sqlite.prepare('SELECT total_cents FROM orders').get()?.total_cents, 3000)
})

test('a week cannot go below what is already ordered', async () => {
  const { api, load } = await open()
  const refused = async (change: (week: Awaited<ReturnType<typeof load>>) => void, status = 409) => {
    const week = await load()
    change(week)
    assert.equal((await api.post('/admin/drop-weeks/1', week)).status, status)
  }
  await refused((week) => (week.items[0].stock = 1))
  await refused((week) => week.items.shift())
  await refused((week) => (week.max_orders = 0))
  await refused((week) => (week.pickup_days = ['2030-01-12']))
  await refused((week) => (week.items[0].id = 99))
  await refused((week) => (week.pickup_days = ['2030-01-14']), 400)
  await refused((week) => (week.cutoff = '2030-01-12T10:00'), 400)
  await refused((week) => (week.items[0].price_cents = 0), 400)
  await refused((week) => (week.items[0].item_name = ' '), 400)
  await refused((week) => (week.items[0].photo_url = 'https://example.com/a.png'), 400)
  await refused((week) => (week.items[0].stock = 2), 200)
})

test('the next week copies the menu, and publishing closes the old week', async () => {
  const { api, load } = await open()
  const { data } = await api.post('/admin/drop-weeks')
  assert.equal((await api.post('/admin/drop-weeks')).status, 409, 'only one draft at a time')

  const draft = await load(data.id)
  assert.equal(draft.week_start, '2030-01-14')
  assert.deepEqual(draft.pickup_days, ['2030-01-18', '2030-01-19'])
  assert.equal(draft.cutoff, '2030-01-16T20:00')
  assert.deepEqual(draft.items.map((item: Item) => [item.stock, item.held]), [[25, 0], [4, 0], [0, 0]])
  assert.equal((await api.get('/drops/current')).data.drop.id, 1, 'a draft stays hidden')

  assert.equal((await api.post(`/admin/drop-weeks/${data.id}/publish`)).status, 200)
  assert.equal((await api.get('/drops/current')).data.drop.id, data.id)
  assert.equal((await load(1)).status, 'closed')
  assert.equal((await api.post('/admin/drop-weeks/1', await load(1))).status, 409)
  assert.equal((await api.post(`/admin/drop-weeks/${data.id}/publish`)).status, 409)
})

test('a week needs food and a later closing time before it goes live', async () => {
  const { api } = await open()
  const { data } = await api.post('/admin/drop-weeks')
  const publish = async () => (await api.post(`/admin/drop-weeks/${data.id}/publish`)).status
  api.sqlite.exec(`UPDATE drop_items SET active = 0 WHERE drop_week_id = ${data.id}`)
  assert.equal(await publish(), 400)
  api.sqlite.exec(`UPDATE drop_items SET active = 1; UPDATE drop_weeks SET cutoff_at = '2020-01-01T00:00:00Z' WHERE id = ${data.id}`)
  assert.equal(await publish(), 400)
})

test('an uploaded photo can be shown on the site', async () => {
  const { api } = await open()
  const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'a.png')
  const { data, status } = await api.upload('/admin/photos', 'photo', png)
  assert.equal(status, 201)
  const res = await api.fetch(data.photo_url.replace('/api', ''))
  assert.equal(res.headers.get('content-type'), 'image/png')
  assert.equal((await api.upload('/admin/photos', 'photo', new File(['<svg>'], 'a.png'))).status, 400)
  assert.equal((await api.fetch('/photos/00')).status, 404)
})
