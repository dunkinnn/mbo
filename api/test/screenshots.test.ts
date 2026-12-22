import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MAX_SCREENSHOT_BYTES } from '../../shared/screenshot.ts'
import { PHONE, createApi } from './helpers.ts'

const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const picture = (bytes = png, size = 100) => {
  const data = new Uint8Array(size)
  data.set(bytes)
  return new File([data], 'receipt.png', { type: 'image/png' })
}
const fields = { phone: PHONE, receipt_no: '7AB1 22CD' }
const pay = (api: ReturnType<typeof createApi>, screenshot?: File) =>
  api.pay('/bookings/MBO-1043', screenshot ? { ...fields, screenshot } : fields)

test('the owner can open the screenshot and nobody else can', async () => {
  const api = createApi()
  assert.equal((await pay(api, picture())).status, 200)
  const { id } = api.sqlite.prepare('SELECT id FROM payments WHERE booking_id = 2').get() as { id: number }
  assert.equal((await api.fetch(`/admin/payments/${id}/screenshot`)).status, 401)

  await api.signIn()
  const res = await api.fetch(`/admin/payments/${id}/screenshot`)
  assert.equal(res.status, 200)
  assert.equal(res.headers.get('content-type'), 'image/png')
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff')
  assert.equal((await res.arrayBuffer()).byteLength, 100)
  assert.equal((await api.get('/admin/bookings/MBO-1043')).data.payments[0].has_screenshot, 1)
})

test('a payment without a screenshot is still saved', async () => {
  const api = createApi()
  assert.equal((await pay(api)).status, 200)
  assert.equal(api.files.size, 0)
  await api.signIn()
  const { data } = await api.get('/admin/bookings/MBO-1043')
  assert.equal(data.payments[0].has_screenshot, 0)
  assert.equal((await api.fetch(`/admin/payments/${data.payments[0].id}/screenshot`)).status, 404)
})

const text = [...'<svg onload=1>'].map((letter) => letter.charCodeAt(0))
for (const [name, file, status] of [
  ['a file that only claims to be a picture', picture(text), 409],
  ['a picture over 5 MB', picture(png, MAX_SCREENSHOT_BYTES + 1), 409],
  ['a much bigger upload', picture(png, MAX_SCREENSHOT_BYTES * 2), 413],
] as const)
  test(`${name} is refused and nothing is saved`, async () => {
    const api = createApi()
    assert.equal((await pay(api, file)).status, status)
    assert.equal(api.files.size, 0)
    assert.equal((await api.post('/bookings/MBO-1043/lookup', { phone: PHONE })).data.status, 'quoted')
  })

test('a wrong mobile number or used receipt saves no file', async () => {
  const api = createApi()
  assert.equal((await api.pay('/bookings/MBO-1043', { ...fields, phone: '0400000000', screenshot: picture() })).status, 404)
  api.sqlite.exec("UPDATE payments SET status = 'confirmed', receipt_no = '7AB1 22CD'")
  assert.equal((await pay(api, picture())).status, 409)
  assert.equal(api.files.size, 0)
})
