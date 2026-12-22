import { saveImage } from './images.ts'
import { readWhenOff } from './records.ts'

type Target = { entity: 'booking' | 'order'; id: number; ref: string; amountCents: number; from: string }

const kinds = { booking: 'deposit', order: 'drop' }

export const getWaitingReceipt = async (db: D1Database, entity: Target['entity'], id: number) => {
  const payment = await db
    .prepare(`SELECT receipt_no FROM payments WHERE ${entity}_id = ? AND status = 'submitted'`)
    .bind(id)
    .first<{ receipt_no: string }>()
  return payment?.receipt_no ?? null
}

// Saves the receipt for the owner to check, and returns a message when it cannot.
export const submitPayment = async (env: Env, target: Target, receipt: string, file: unknown) => {
  const db = env.DB
  const { entity, id, ref, amountCents, from } = target

  const used = await db
    .prepare(`SELECT 1 FROM payments WHERE receipt_no = ? AND status = 'confirmed'`)
    .bind(receipt)
    .first()
  if (used) return 'That receipt number was already used. Check it and try again.'

  const screenshot = await saveImage(env.FILES, 'receipts', file)
  if ('error' in screenshot) return screenshot.error
  if (!screenshot.key) return 'Add a screenshot of your receipt.'

  const amount = (amountCents / 100).toLocaleString('en-AU')
  // Every insert checks the status again, so a second submit at the same moment saves nothing.
  const stillWaiting = `FROM ${entity}s WHERE id = ? AND status = ?`
  const results = await db.batch([
    db
      .prepare(
        `INSERT INTO payments (kind, ${entity}_id, amount_cents, reference, receipt_no, screenshot_url)
         SELECT ?, id, ?, ref, ?, ? ${stillWaiting}`,
      )
      .bind(kinds[entity], amountCents, receipt, screenshot.key, id, from),
    db
      .prepare(
        `INSERT INTO status_history (entity, entity_id, from_status, to_status, actor)
         SELECT ?, id, status, 'payment_submitted', 'customer' ${stillWaiting}`,
      )
      .bind(entity, id, from),
    db
      .prepare(
        `INSERT INTO notifications (${entity}_id, kind, body, read_at)
         SELECT id, 'payment_submitted', ?, ${readWhenOff('payments')} ${stillWaiting}`,
      )
      .bind(`${ref}: $${amount} sent, receipt ${receipt}`, id, from),
    db
      .prepare(`UPDATE ${entity}s SET status = 'payment_submitted' WHERE id = ? AND status = ?`)
      .bind(id, from),
  ])
  if (results.at(-1)?.meta.changes) return null
  await env.FILES.delete(screenshot.key)
  return `This ${entity} is not waiting for a payment.`
}
