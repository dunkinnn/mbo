export const formatMoney = (cents: number) =>
  (cents / 100).toLocaleString('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: cents % 100 ? 2 : 0,
  })

// Returns cents, or null when the text is not an amount like 35 or 35.50.
export const toCents = (text: string) =>
  /^\d+(\.\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text) * 100) : null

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

const eventDateFormat = new Intl.DateTimeFormat('en-AU', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export const formatEventDate = (date: string) => eventDateFormat.format(new Date(date))

const longDayFormat = new Intl.DateTimeFormat('en-AU', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export const formatLongDay = (date: string) => longDayFormat.format(new Date(date))

// Shows a month such as 2030-01 as January 2030 or Jan.
export const formatMonth = (month: string, style: 'long' | 'short' = 'long') =>
  new Date(`${month}-01`).toLocaleDateString('en-AU', {
    month: style,
    year: style === 'long' ? 'numeric' : undefined,
    timeZone: 'UTC',
  })

// Stays in brackets until the owner sets the reply time.
export const replyTime = (hours: number | null | undefined) =>
  hours ? `${hours} hour${hours === 1 ? '' : 's'}` : '[24 hours]'

const dateTimeFormat = new Intl.DateTimeFormat('en-AU', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Australia/Melbourne',
})

export const formatDateTime = (iso: string) => dateTimeFormat.format(new Date(iso))

const timeFormat = new Intl.DateTimeFormat('en-AU', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
})

export const formatTime = (time: string) => timeFormat.format(new Date(`1970-01-01T${time}Z`))

export const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
