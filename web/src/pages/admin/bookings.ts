import type { Method } from '../../../../shared/booking.ts'
import type { BookingStatus } from '../../../../shared/status.ts'
import type { Action } from './ActionLabel.tsx'
import { formatEventDate, formatMoney, formatTime } from '../../lib/format.ts'

export type BookingRow = {
  ref: string
  status: BookingStatus
  occasion: string
  event_date: string
  guests: number
  total_cents: number
  name: string
}

export type PickedDish = { id: number; kind: 'main' | 'side'; name: string }

export type Payment = {
  id: number
  amount_cents: number
  receipt_no: string
  status: 'submitted' | 'confirmed' | 'rejected'
  reject_reason: string | null
  has_screenshot: 0 | 1
  created_at: string
}

export type BookingDetails = BookingRow & {
  serve_time: string
  method: Method
  address: string | null
  dietary_notes: string | null
  price_per_head_cents: number
  deposit_cents: number
  owner_note: string | null
  created_at: string
  mains_allowed: number
  sides_allowed: number
  phone: string
  email: string | null
  instagram: string | null
  suburb: string | null
  other_bookings: number
  dishes: PickedDish[]
  payments: Payment[]
  payid: string
  payid_name: string
  pickup_address: string | null
  prep: string[]
}

export const statusText: Record<BookingStatus, { label: string; action: Action; next: string }> = {
  requested: {
    label: 'Needs reply',
    action: 'Reply',
    next: 'Next: check the details, confirm the menu and price, then email the deposit details.',
  },
  quoted: {
    label: 'Waiting for payment',
    action: 'View',
    next: 'Next: email the deposit details, then wait for the customer to pay.',
  },
  payment_submitted: {
    label: 'Payment to check',
    action: 'Check payment',
    next: 'Next: find this transfer in your bank app. If the amount and description match, confirm it.',
  },
  booked: {
    label: 'Paid and booked',
    action: 'View',
    next: 'All set. Work through the prep list, then mark it completed after the event.',
  },
  completed: { label: 'Completed', action: 'View', next: 'This event is finished.' },
  declined: { label: 'Declined', action: 'View', next: 'You declined this request.' },
  cancelled: { label: 'Cancelled', action: 'View', next: 'This booking was cancelled.' },
}

// Writes the email for where the booking is now, ready for the owner to check and send.
export const customerEmail = (booking: BookingDetails, business: string) => {
  const { ref, status, name, guests, occasion, total_cents, deposit_cents, owner_note } = booking
  const event = `${occasion === 'Other' ? 'event' : occasion.toLowerCase()} for ${guests} on ${formatEventDate(booking.event_date)}`
  const total = formatMoney(total_cents)
  const deposit = formatMoney(deposit_cents)
  const payLink = `${window.location.origin}/book/pay/${ref}`
  const menu = booking.dishes.map((dish) => dish.name).join(', ')
  const pickup =
    booking.method === 'pickup' && booking.pickup_address ? ` Pickup is from ${booking.pickup_address}.` : ''
  const howToPay = `Please send the ${deposit} deposit by PayID to ${booking.payid} (${booking.payid_name}) with ${ref} as the description. Then enter your receipt number here: ${payLink}`
  const rejected = booking.payments[0]?.status === 'rejected' ? booking.payments[0] : null

  const messages: Record<BookingStatus, [string, string]> = {
    requested: ['About your request', `Thanks for your request for a ${event}. `],
    quoted: rejected
      ? [
          'We could not match your deposit',
          `We could not match the deposit for your ${event}: ${rejected.reject_reason}\n\n${howToPay}`,
        ]
      : [
          'Your menu is confirmed',
          `Your ${event} is confirmed at ${formatMoney(booking.price_per_head_cents)} a head (${total}).\n\nMenu: ${menu}\n\n${howToPay}\n\nYour date is locked in once we have your deposit.`,
        ],
    payment_submitted: ['We are checking your deposit', `We are checking the deposit for your ${event}. `],
    booked: [
      "You're booked",
      `We have your ${deposit} deposit, so your ${event} at ${formatTime(booking.serve_time)} is booked.${pickup} The balance of ${formatMoney(total_cents - deposit_cents)} is due on the day.`,
    ],
    completed: ['Thanks for booking with us', `Thanks for having us at your ${event}. We hope everyone loved the food.`],
    declined: ['About your request', `Sorry, we cannot take your ${event}. ${owner_note ?? ''}`],
    cancelled: ['Your booking is cancelled', `Your ${event} is cancelled. ${owner_note ?? ''}`],
  }
  const [subject, text] = messages[status]
  const body = `Hi ${name},\n\n${text.trim()}\n\n${business}`
  return `mailto:${booking.email}?subject=${encodeURIComponent(`${subject} (${ref})`)}&body=${encodeURIComponent(body)}`
}
