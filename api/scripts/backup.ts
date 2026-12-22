// Saves the live database as one SQL file on this computer.
import { mkdirSync, writeFileSync } from 'node:fs'
import { isSaved, toSql, type Row } from './backup-sql.ts'
import { DATABASE_ID, runD1 } from './database.ts'

const query = (sql: string): Row[] => {
  const { status, stdout } = runD1(`query ${DATABASE_ID} --sql "${sql}"`, ['inherit', 'pipe', 'inherit'])
  if (status !== 0) throw new Error('The backup stopped, because the live database did not answer.')
  const answer = JSON.parse(stdout)
  const [first] = Array.isArray(answer) ? answer : answer.result
  if (!Array.isArray(first?.results)) throw new Error('The backup stopped, because the answer was not understood.')
  return first.results
}

const names = query("SELECT name FROM sqlite_master WHERE type = 'table'").map((row) => String(row.name))
const tables = names.filter(isSaved).map((name) => ({ name, rows: query(`SELECT * FROM ${name}`) }))

const file = `backups/mbo-${new Date().toISOString().slice(0, 16).replace(':', '')}.sql`
mkdirSync('backups', { recursive: true })
writeFileSync(file, toSql(tables))
for (const { name, rows } of tables) console.log(`${name}: ${rows.length}`)
console.log(`Saved api/${file}. It holds customer details, so keep it private.`)
