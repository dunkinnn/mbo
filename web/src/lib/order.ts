export type OrderLine = { name: string; qty: number; price_cents: number }

export type Order = {
  pickup_day: string
  pickup_window: string
  total_cents: number
  lines: OrderLine[]
}

export const countItems = (lines: OrderLine[]) => {
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  return `${count} item${count === 1 ? '' : 's'}`
}
