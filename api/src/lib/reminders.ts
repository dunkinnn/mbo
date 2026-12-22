import { addDays, melbourneDate } from '../../../shared/melbourne.ts'

// Waits on the owner to confirm the number of hours.
const UNPAID_DEPOSIT_HOURS = 48

// Adds each reminder once, because the key of a second one is ignored.
export const addReminders = (db: D1Database, now: Date) => {
  const tomorrow = addDays(melbourneDate(now), 1)
  return db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO notifications (booking_id, kind, body, once_key)
         SELECT id, 'event_tomorrow', ref || ': event tomorrow at ' || serve_time || ', ' || guests || ' guests',
           'event-' || id || '-' || event_date
         FROM bookings WHERE status = 'booked' AND event_date = ?`,
      )
      .bind(tomorrow),
    db
      .prepare(
        `INSERT OR IGNORE INTO notifications (drop_week_id, kind, body, once_key)
         SELECT drop_week_id, 'pickup_tomorrow', 'Weekly drop pickup tomorrow, paid orders: ' || COUNT(*),
           'pickup-' || pickup_day
         FROM orders WHERE status = 'paid' AND pickup_day = ? GROUP BY drop_week_id`,
      )
      .bind(tomorrow),
    db
      .prepare(
        `INSERT OR IGNORE INTO notifications (drop_week_id, kind, body, once_key)
         SELECT w.id, 'drop_closed',
           'Weekly drop pre-orders closed, paid orders: ' || COUNT(CASE WHEN o.status IN ('paid', 'picked_up') THEN 1 END)
             || ', payments to check: ' || COUNT(CASE WHEN o.status = 'payment_submitted' THEN 1 END),
           'closed-' || w.id || '-' || w.cutoff_at
         FROM drop_weeks w LEFT JOIN orders o ON o.drop_week_id = w.id
         WHERE w.status <> 'draft' AND datetime(w.cutoff_at) <= datetime(?) GROUP BY w.id`,
      )
      .bind(now.toISOString()),
    db
      .prepare(
        `INSERT OR IGNORE INTO notifications (booking_id, kind, body, once_key)
         SELECT b.id, 'deposit_unpaid', b.ref || ': deposit not paid after ${UNPAID_DEPOSIT_HOURS} hours',
           'unpaid-' || b.id || '-' || MAX(h.at)
         FROM bookings b JOIN status_history h
           ON h.entity = 'booking' AND h.entity_id = b.id AND h.to_status = 'quoted'
         WHERE b.status = 'quoted' GROUP BY b.id
         HAVING datetime(MAX(h.at), '+${UNPAID_DEPOSIT_HOURS} hours') <= datetime(?)`,
      )
      .bind(now.toISOString()),
  ])
}
