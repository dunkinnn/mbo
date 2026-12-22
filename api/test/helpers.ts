import { readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import app from '../src/index.ts'
import { hashPassword } from '../src/lib/password.ts'

const readSql = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const migrations = readdirSync(new URL('../migrations/', import.meta.url))
  .sort()
  .map((file) => `migrations/${file}`)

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
const receipt = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'receipt.jpg', { type: 'image/jpeg' })
const passwordHash = await hashPassword(OWNER.password)

// Starts every test with a fresh copy of the tables and the placeholder data.
export const createApi = () => {
  const sqlite = new DatabaseSync(':memory:')
  for (const file of [...migrations, 'seed.sql'])
    sqlite.exec(readSql(file))
  sqlite
    .prepare('INSERT INTO owner_users (id, email, password_hash) VALUES (1, ?, ?)')
    .run(OWNER.email, passwordHash)

  const files = new Map<string, { bytes: ArrayBuffer; httpMetadata: { contentType: string } }>()
  // Keeps files in memory with the few R2 methods that the API uses.
  const bucket = {
    put: async (key: string, bytes: ArrayBuffer, { httpMetadata }: { httpMetadata: { contentType: string } }) => {
      files.set(key, { bytes, httpMetadata })
    },
    get: async (key: string) => {
      const file = files.get(key)
      return file ? { ...file, body: new Blob([file.bytes]).stream() } : null
    },
    delete: async (key: string) => {
      files.delete(key)
    },
  }
  const env = { DB: asD1(sqlite), FILES: bucket }
  let cookie = ''

  const send = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const isForm = body instanceof FormData
    const res = await app.fetch(
      new Request(`http://localhost/api${path}`, {
        method,
        headers: { origin: ORIGIN, cookie, ...(isForm ? {} : { 'content-type': 'application/json' }), ...headers },
        body: isForm || body === undefined ? body : JSON.stringify(body),
      }),
      env as never,
    )
    return { status: res.status, headers: res.headers, data: await res.json() }
  }

  return {
    sqlite,
    env,
    files,
    fetch: (path: string) =>
      app.fetch(new Request(`http://localhost/api${path}`, { headers: { cookie } }), env as never),
    upload: (path: string, name: string, file: File) => {
      const form = new FormData()
      form.set(name, file)
      return send('POST', path, form)
    },
    // Adds a sample screenshot, unless the test sends its own.
    pay: (path: string, fields: Record<string, string | File>) => {
      const form = new FormData()
      for (const [name, value] of Object.entries({ screenshot: receipt, ...fields })) form.set(name, value)
      return send('POST', `${path}/payment`, form)
    },
    get: (path: string) => send('GET', path),
    post: (path: string, body: unknown = {}, headers?: Record<string, string>) => send('POST', path, body, headers),
    signIn: async () => {
      const res = await send('POST', '/admin/login', OWNER)
      cookie = res.headers.get('set-cookie')?.split(';')[0] ?? ''
      return res
    },
  }
}
