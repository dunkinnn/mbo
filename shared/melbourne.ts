const HOUR = 3_600_000
const DAY = 24 * HOUR

const wallFormat = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Australia/Melbourne',
})

// Turns a moment into Melbourne time, such as 2030-01-09T20:00.
export const toMelbourne = (at: Date | number) => wallFormat.format(at).replace(' ', 'T')

export const melbourneDate = (at: Date | number) => toMelbourne(at).slice(0, 10)

// Turns Melbourne time into UTC, and tries both offsets because of daylight saving.
export const fromMelbourne = (wall: string) => {
  const utc = Date.parse(`${wall}:00Z`)
  const at = [11, 10].map((hours) => utc - hours * HOUR).find((time) => toMelbourne(time) === wall)
  return new Date(at ?? utc - 10 * HOUR).toISOString().replace('.000', '')
}

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)

// Moves a month such as 2030-01 forward or back.
export const addMonths = (month: string, count: number) => {
  const [year, number] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7)
}

// Drop weeks start on Monday.
export const mondayOf = (date: string) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7))

export const isRealDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false
  const at = Date.parse(value)
  return !Number.isNaN(at) && new Date(at).toISOString().startsWith(value)
}
