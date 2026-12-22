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

const eventDateFormat = new Intl.DateTimeFormat('en-AU', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export const formatEventDate = (date: string) => eventDateFormat.format(new Date(date))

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
