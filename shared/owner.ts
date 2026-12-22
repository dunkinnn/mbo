export const MIN_PASSWORD = 10

// The jobs to tick off before a booked event, in the order they happen.
export const prepSteps = [
  { id: 'ingredients', label: 'Order ingredients' },
  { id: 'time', label: 'Confirm pickup or delivery time' },
  { id: 'pack', label: 'Prep and pack' },
  { id: 'balance', label: 'Collect the balance on the day' },
] as const

export type PrepStep = (typeof prepSteps)[number]['id']
