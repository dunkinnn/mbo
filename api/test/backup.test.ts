import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { isSaved, toSql, type Row } from '../scripts/backup-sql.ts'

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

const createDatabase = (setup: string) => {
  const db = new DatabaseSync(':memory:')
  for (const file of readdirSync(new URL('../migrations/', import.meta.url)).sort()) db.exec(read(`migrations/${file}`))
  db.exec(read(setup))
  return db
}

const dump = (db: DatabaseSync) =>
  db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map((row) => String(row.name))
    .filter(isSaved)
    .map((name) => ({ name, rows: db.prepare(`SELECT * FROM ${name}`).all() as Row[] }))

test('a backup restores into a new live database', () => {
  const old = createDatabase('seed.sql')
  old.exec("UPDATE customers SET name = 'Sample O''B; -- x' WHERE id = 1")
  const saved = dump(old)
  assert.ok(saved.length > 10 && saved.some(({ rows }) => rows.length > 1))

  const fresh = createDatabase('live-setup.sql')
  fresh.exec(`BEGIN; ${toSql(saved)} COMMIT;`)
  assert.deepEqual(dump(fresh), saved)
})

test('a backup leaves out logins', () => {
  assert.deepEqual(['owner_users', 'sessions', 'attempts', 'd1_migrations', 'bookings'].filter(isSaved), ['bookings'])
})
