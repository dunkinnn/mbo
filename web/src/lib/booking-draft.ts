import type { Method, Occasion } from '../../../shared/booking.ts'

export type Draft = {
  guests: number
  mains: number[]
  sides: number[]
  event_date: string
  serve_time: string
  occasion: Occasion
  method: Method
  address: string
  name: string
  phone: string
  email: string
  instagram: string
  suburb: string
  dietary_notes: string
}

const KEY = 'mbo-booking'

export const emptyDraft: Draft = {
  guests: 40,
  mains: [],
  sides: [],
  event_date: '',
  serve_time: '',
  occasion: 'Birthday',
  method: 'pickup',
  address: '',
  name: '',
  phone: '',
  email: '',
  instagram: '',
  suburb: '',
  dietary_notes: '',
}

export const loadDraft = (): Draft => {
  try {
    return { ...emptyDraft, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }
  } catch {
    return emptyDraft
  }
}

export const saveDraft = (draft: Draft) => sessionStorage.setItem(KEY, JSON.stringify(draft))

export const clearDraft = () => sessionStorage.removeItem(KEY)
