import { melbourneDate } from './melbourne.ts'

export const MAX_GUESTS = 150

export const occasions = ['Birthday', 'Work event', 'Party', 'Other'] as const
export type Occasion = (typeof occasions)[number]

export const methods = ['pickup', 'delivery'] as const
export type Method = (typeof methods)[number]

// The form and the API both use these character limits.
export const limits = {
  name: 100,
  phone: 20,
  email: 200,
  instagram: 50,
  suburb: 100,
  address: 200,
  dietary_notes: 1000,
  receipt_no: 40,
  reason: 500,
  item_name: 100,
  item_description: 300,
  drop_unit: 30,
  pickup_window: 60,
  business_name: 60,
  payid: 100,
  payid_name: 100,
  pickup_address: 200,
  delivery_info: 120,
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

// Returns an Australian mobile as 04 and 8 digits, or null when it is not one.
export const cleanPhone = (value: string) => {
  const digits = value.replace(/[\s()-]/g, '').replace(/^\+?61/, '0')
  return /^04\d{8}$/.test(digits) ? digits : null
}

// Events start from tomorrow until the owner sets a lead time.
export const earliestEventDate = (leadTimeDays: number | null) =>
  melbourneDate(Date.now() + (leadTimeDays ?? 1) * 86_400_000)
