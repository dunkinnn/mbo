export const MIN_PASSWORD = 10

// The alerts the owner can switch off, named after their settings column.
export const alertKinds = [
  { id: 'alert_requests', label: 'A new catering request comes in' },
  { id: 'alert_payments', label: 'A customer says they paid' },
  { id: 'alert_orders', label: 'A weekly drop pre-order comes in' },
] as const

// The jobs to tick off before a booked event, in the order they happen.
export const prepSteps = [
  { id: 'ingredients', label: 'Order ingredients' },
  { id: 'time', label: 'Confirm pickup or delivery time' },
  { id: 'pack', label: 'Prep and pack' },
  { id: 'balance', label: 'Collect the balance on the day' },
] as const

export type PrepStep = (typeof prepSteps)[number]['id']
