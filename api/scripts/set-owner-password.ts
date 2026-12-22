// Creates the owner login or changes its password in the local database.
import { spawnSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { isEmail } from '../../shared/booking.ts'
import { MIN_PASSWORD } from '../../shared/owner.ts'
import { hashPassword } from '../src/lib/password.ts'

const DATABASE_ID = '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b'

let hidden = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk)
    done()
  },
})
const prompt = createInterface({ input: process.stdin, output, terminal: true })

const askHidden = async (question: string) => {
  process.stdout.write(question)
  hidden = true
  const answer = await prompt.question('')
  hidden = false
  process.stdout.write('\n')
  return answer
}

const email = (await prompt.question('Owner email: ')).trim().toLowerCase()
const password = await askHidden(`Password (at least ${MIN_PASSWORD} characters, hidden while you type): `)
const again = await askHidden('Type it again: ')
prompt.close()

const problem =
  (!isEmail(email) && 'That is not an email address.') ||
  (password.length < MIN_PASSWORD && `Use at least ${MIN_PASSWORD} characters.`) ||
  (password !== again && 'The two passwords are different.')
if (problem) {
  console.error(`${problem} Nothing was changed.`)
  process.exit(1)
}

const folder = '.wrangler/owner'
const file = `owner-${Date.now()}.sql`
mkdirSync(folder, { recursive: true })
writeFileSync(
  `${folder}/${file}`,
  `INSERT INTO owner_users (id, email, password_hash) VALUES (1, '${email.replaceAll("'", "''")}', '${await hashPassword(password)}')
ON CONFLICT (id) DO UPDATE SET email = excluded.email, password_hash = excluded.password_hash;
DELETE FROM sessions;
`,
)
const { status } = spawnSync(
  `cf d1 migrations apply ${DATABASE_ID} --local --dir ${folder} --pattern ${folder}/${file}`,
  { shell: true, stdio: 'inherit' },
)
rmSync(folder, { recursive: true })
console.log(status === 0 ? 'Done. Sign in at http://localhost:5173/admin/login' : 'The password was not saved.')
process.exitCode = status ?? 1
