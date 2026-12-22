// Cloudflare Workers refuse more than 100,000 rounds.
const ROUNDS = 100_000

const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g) ?? [], (pair) => parseInt(pair, 16))

const derive = async (password: string, salt: Uint8Array<ArrayBuffer>, rounds: number) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
    key,
    256,
  )
  return new Uint8Array(bits)
}

export const randomHex = (length: number) => toHex(crypto.getRandomValues(new Uint8Array(length)))

export const sha256 = async (text: string) =>
  toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))))

// Saves the rounds and salt with the hash, so the rounds can change later.
export const hashPassword = async (password: string) => {
  const salt = randomHex(16)
  return `${ROUNDS}:${salt}:${toHex(await derive(password, fromHex(salt), ROUNDS))}`
}

export const checkPassword = async (password: string, saved: string) => {
  const [rounds, salt, hash] = saved.split(':')
  const actual = await derive(password, fromHex(salt), Number(rounds))
  const expected = fromHex(hash)
  // Compares every byte so the time taken gives nothing away.
  return expected.length === actual.length && actual.reduce((diff, byte, i) => diff | (byte ^ expected[i]), 0) === 0
}
