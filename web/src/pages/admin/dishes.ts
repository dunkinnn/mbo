import type { Dish } from '../../lib/api.ts'

// A dish in the menu list, which can be on the website, in a booking or neither.
export type ListDish = Dish & { active: 0 | 1; used: 0 | 1; drop_price_cents: number | null }

export const kinds = [
  { kind: 'main', title: 'Mains', one: 'main' },
  { kind: 'side', title: 'Sides', one: 'side' },
] as const

// The row is gone after a dish leaves, so its list title takes the focus once the dialog has closed.
export const focusTitle = (kind: Dish['kind']) => setTimeout(() => document.getElementById(`${kind}-title`)?.focus())

export const priceText = (cents: number | null) => (cents === null ? '' : String(cents / 100))
