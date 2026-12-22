import { addDays, addMonths } from '../../../../shared/melbourne.ts'
import type { ComingDay, Month, NextBooking } from './Dashboard.tsx'

// Fills the dashboard cards until real bookings come in, and is never saved.
export const sampleNext = (today: string): NextBooking => ({
  ref: 'MBO-0000',
  name: 'Sample A.',
  email: null,
  occasion: 'Birthday',
  event_date: addDays(today, 5),
  serve_time: '13:00',
  method: 'pickup',
  guests: 40,
  total_cents: 140000,
  prep: ['ingredients'],
})

const sales = [
  [2106, 1794],
  [3400, 1600],
  [2820, 1880],
  [4575, 1525],
  [5214, 1386],
  [6059, 1241],
]

export const sampleMonths = (month: string): Month[] =>
  sales.map(([catering, drop], i) => ({
    month: addMonths(month, i + 1 - sales.length),
    catering_cents: catering * 100,
    drop_cents: drop * 100,
    events: 3,
    guests: 190,
    orders: i === sales.length - 1 ? 38 : 43,
  }))

export const sampleComing = (today: string): ComingDay[] => [
  { key: 'a', date: addDays(today, 3), title: 'Weekly drop pickup', text: '12 paid orders' },
  { key: 'b', date: addDays(today, 5), title: 'Birthday · 40 guests', text: 'Sample A. · Paid and booked', isNext: true },
  { key: 'c', date: addDays(today, 11), title: 'Work event · 100 guests', text: 'Sample B. · Needs reply' },
  { key: 'd', date: addDays(today, 20), title: 'Party · 50 guests', text: 'Sample C. · Waiting for payment' },
]
