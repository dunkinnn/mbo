import { limits } from '../../../shared/booking.ts'

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

// Returns trimmed text, or null when a field is not text or is too long.
export const readText = (body: Record<string, unknown>, field: keyof typeof limits) => {
  const value = body[field] ?? ''
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length <= limits[field] ? trimmed : null
}
