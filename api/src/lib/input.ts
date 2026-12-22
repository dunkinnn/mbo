import { limits } from '../../../shared/booking.ts'

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

export const isIdList = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every(Number.isInteger) && new Set(value).size === value.length

export const isCount = (value: unknown, max: number): value is number =>
  Number.isInteger(value) && Number(value) >= 0 && Number(value) <= max

export const isPhoto = (value: unknown) => /^\/api\/photos\/[0-9a-f]{32}$/.test(String(value))

// Finds the text anywhere, and treats % and _ as normal characters.
export const likeText = (text: string) => `%${text.trim().replace(/[\\%_]/g, '\\$&')}%`

// Returns trimmed text, or null when a field is not text or is too long.
export const readText = (body: Record<string, unknown>, field: keyof typeof limits) => {
  const value = body[field] ?? ''
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length <= limits[field] ? trimmed : null
}
