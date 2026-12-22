import type { BookingStatus } from '../../../shared/status.ts'

type Booking = { id: number; ref: string; status: BookingStatus }

// Changes the status with its history and alert, and returns false when another change came first.
export const moveBooking = async (
  db: D1Database,
  { id, ref, status }: Booking,
  to: BookingStatus,
  alert: string,
  changes: D1PreparedStatement[] = [],
) => {
  const stillSame = 'FROM bookings WHERE id = ? AND status = ?'
  const results = await db.batch([
    ...changes,
    db
      .prepare(
        `INSERT INTO status_history (entity, entity_id, from_status, to_status, actor)
         SELECT 'booking', id, status, ?, 'owner' ${stillSame}`,
      )
      .bind(to, id, status),
    db
      .prepare(`INSERT INTO notifications (booking_id, kind, body) SELECT id, ?, ? ${stillSame}`)
      .bind(`booking_${to}`, `${ref}: ${alert}`, id, status),
    // The status changes last because the other statements look for the old one.
    db.prepare('UPDATE bookings SET status = ? WHERE id = ? AND status = ?').bind(to, id, status),
  ])
  return Boolean(results.at(-1)?.meta.changes)
}
