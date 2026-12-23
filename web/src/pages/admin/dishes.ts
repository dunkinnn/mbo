import type { Dish } from '../../lib/api.ts'

// A dish in the menu list, which can be on the website, in a booking or neither.
export type ListDish = Dish & {
  active: 0 | 1
  used: 0 | 1
  drop_price_cents: number | null
  // How the price is sold, such as 5 serves or per kg.
  drop_unit: string | null
}

export const kinds = [
  { kind: 'main', title: 'Mains', one: 'main' },
  { kind: 'side', title: 'Sides', one: 'side' },
] as const

// Warns before a kind has no dish left for customers to pick.
export const lastWarning = (dishes: ListDish[], { id, kind, active }: ListDish) =>
  active && !dishes.some((dish) => dish.kind === kind && dish.active && dish.id !== id)
    ? `It is the last ${kind} on the website, so nobody can book catering until you add another one.`
    : ''

export const priceText = (cents: number | null) => (cents === null ? '' : String(cents / 100))
