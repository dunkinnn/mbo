import { readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import app from '../src/index.ts'
import { hashPassword } from '../src/lib/password.ts'

const readSql = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

// Gives node:sqlite the few D1 methods that the API uses.
const asD1 = (sqlite: DatabaseSync) => {
  const prepare = (sql: string, values: SQLInputValue[] = []) => {
    const all = () => {
      const statement = sqlite.prepare(sql)
      const results = statement.all(...values)
      const { changes } = sqlite.prepare('SELECT changes() AS changes').get() as { changes: number }
      return { results, meta: { changes } }
    }
    return {
      bind: (...next: SQLInputValue[]) => prepare(sql, next),
      all: async () => all(),
      run: async () => all(),
      first: async () => all().results[0] ?? null,
      now: all,
    }
  }
  return {
    prepare: (sql: string) => prepare(sql),
    batch: async (statements: ReturnType<typeof prepare>[]) => {
      sqlite.exec('BEGIN')
      try {
        const results = statements.map((statement) => statement.now())
        sqlite.exec('COMMIT')
        return results
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    },
  }
}

export const ORIGIN = 'http://localhost:5173'
export const OWNER = { email: 'owner@example.com', password: 'sample-password' }
export const PHONE = '0491 570 006'
const passwordHash = await hashPassword(OWNER.password)

// Starts every test with a fresh copy of the tables and the placeholder data.
export const createApi = () => {
  const sqlite = new DatabaseSync(':memory:')
  for (const file of ['migrations/0001_init.sql', 'migrations/0002_owner_sessions.sql', 'seed.sql'])
    sqlite.exec(readSql(file))
  sqlite
    .prepare('INSERT INTO owner_users (id, email, password_hash) VALUES (1, ?, ?)')
    .run(OWNER.email, passwordHash)

  const env = { DB: asD1(sqlite) }
  let cookie = ''

  const send = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const res = await app.fetch(
      new Request(`http://localhost/api${path}`, {
        method,
        headers: { origin: ORIGIN, cookie, 'content-type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      env as never,
    )
    return { status: res.status, headers: res.headers, data: await res.json() }
  }

  return {
    sqlite,
    env,
    get: (path: string) => send('GET', path),
    post: (path: string, body: unknown = {}, headers?: Record<string, string>) => send('POST', path, body, headers),
    signIn: async () => {
      const res = await send('POST', '/admin/login', OWNER)
      cookie = res.headers.get('set-cookie')?.split(';')[0] ?? ''
      return res
    },
  }
}
