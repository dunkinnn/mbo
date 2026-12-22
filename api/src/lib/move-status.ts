import type { BookingStatus, OrderStatus } from '../../../shared/status.ts'

type Moves = { booking: BookingStatus; order: OrderStatus }

// Changes the status with its history and alert, and returns false when another change came first.
export const moveStatus = async <Entity extends keyof Moves>(
  db: D1Database,
  entity: Entity,
  { id, ref, status }: { id: number; ref: string; status: Moves[Entity] },
  to: Moves[Entity],
  alert: string,
  changes: D1PreparedStatement[] = [],
) => {
  const stillSame = `FROM ${entity}s WHERE id = ? AND status = ?`
  const results = await db.batch([
    ...changes,
    db
      .prepare(
        `INSERT INTO status_history (entity, entity_id, from_status, to_status, actor)
         SELECT ?, id, status, ?, 'owner' ${stillSame}`,
      )
      .bind(entity, to, id, status),
    // The owner made this change, so it starts as read.
    db
      .prepare(
        `INSERT INTO notifications (${entity}_id, kind, body, read_at)
         SELECT id, ?, ?, CURRENT_TIMESTAMP ${stillSame}`,
      )
      .bind(`${entity}_${to}`, `${ref}: ${alert}`, id, status),
    // The status changes last because the other statements look for the old one.
    db.prepare(`UPDATE ${entity}s SET status = ? WHERE id = ? AND status = ?`).bind(to, id, status),
  ])
  return Boolean(results.at(-1)?.meta.changes)
}
