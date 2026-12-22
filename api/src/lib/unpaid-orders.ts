import { UNPAID_HOLD_HOURS } from '../../../shared/drop.ts'

// The hold starts again when the owner says a payment does not match.
const heldFrom = `COALESCE((
  SELECT MAX(h.at) FROM status_history h
  WHERE h.entity = 'order' AND h.entity_id = o.id AND h.to_status = 'awaiting_payment'
), o.created_at)`

// The cut-off ends the hold early, unless the hold started after it.
export const payBy = `MIN(
  datetime(${heldFrom}, '+${UNPAID_HOLD_HOURS} hours'),
  CASE WHEN datetime(${heldFrom}) < datetime(w.cutoff_at) THEN datetime(w.cutoff_at) ELSE '9999' END
)`

const expiredOrders = `
  SELECT o.id FROM orders o JOIN drop_weeks w ON w.id = o.drop_week_id
  WHERE o.status = 'awaiting_payment' AND ${payBy} <= datetime(?1)`

// Cancels expired orders and puts their portions back on sale.
export const cancelUnpaidOrders = (db: D1Database, now: Date) => {
  const run = (sql: string) => db.prepare(sql).bind(now.toISOString())
  // The status changes last because the other statements look for unpaid orders.
  return db.batch([
    run(
      `UPDATE drop_items SET held = held - (
         SELECT SUM(l.qty) FROM order_lines l
         WHERE l.drop_item_id = drop_items.id AND l.order_id IN (${expiredOrders})
       )
       WHERE id IN (SELECT drop_item_id FROM order_lines WHERE order_id IN (${expiredOrders}))`,
    ),
    run(
      `UPDATE drop_weeks SET orders_held = orders_held - (
         SELECT COUNT(*) FROM orders x WHERE x.drop_week_id = drop_weeks.id AND x.id IN (${expiredOrders})
       )
       WHERE id IN (SELECT drop_week_id FROM orders WHERE id IN (${expiredOrders}))`,
    ),
    run(
      `INSERT INTO status_history (entity, entity_id, from_status, to_status, actor)
       SELECT 'order', id, status, 'cancelled', 'system' FROM orders WHERE id IN (${expiredOrders})`,
    ),
    run(
      `INSERT INTO notifications (order_id, kind, body, read_at)
       SELECT id, 'order_expired', ref || ': not paid in time, portions are back on sale', CURRENT_TIMESTAMP
       FROM orders WHERE id IN (${expiredOrders})`,
    ),
    run(`UPDATE orders SET status = 'cancelled' WHERE id IN (${expiredOrders})`),
  ])
}
