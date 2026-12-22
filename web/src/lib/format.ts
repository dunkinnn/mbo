export const formatMoney = (cents: number) =>
  (cents / 100).toLocaleString('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: cents % 100 ? 2 : 0,
  })

const cutoffFormat = new Intl.DateTimeFormat('en-AU', {
  weekday: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Australia/Melbourne',
})

export const formatCutoff = (iso: string) => cutoffFormat.format(new Date(iso))

// Pickup days are plain dates, so UTC keeps the weekday from shifting.
const weekdayFormat = new Intl.DateTimeFormat('en-AU', { weekday: 'long', timeZone: 'UTC' })
const orList = new Intl.ListFormat('en-AU', { type: 'disjunction' })

export const formatDays = (dates: string[]) =>
  orList.format(dates.map((date) => weekdayFormat.format(new Date(date))))
