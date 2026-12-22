import type { OrderStatus } from '../../../../shared/status.ts'
import { formatLongDay, formatMoney } from '../../lib/format.ts'
import type { OrderLine } from '../../lib/order.ts'
import type { Payment } from './bookings.ts'

export type WeekStatus = 'draft' | 'live' | 'closed'

export type WeekRow = { id: number; week_start: string; status: WeekStatus }

// One pickup day with its number of paid orders.
export type PickupDay = { day: string; week_id: number; orders: number }

export type DropOrderDetails = {
  ref: string
  status: OrderStatus
  pickup_day: string
  pickup_window: string
  pickup_address: string | null
  total_cents: number
  created_at: string
  name: string
  phone: string
  email: string | null
  lines: OrderLine[]
  payment: Payment | null
}

export const orderText: Record<OrderStatus, { label: string; next: string }> = {
  awaiting_payment: {
    label: 'Waiting for payment',
    next: 'The customer has not sent a payment yet. Unpaid orders cancel by themselves.',
  },
  payment_submitted: {
    label: 'Payment to check',
    next: 'Next: find this transfer in your bank app. If the amount and description match, confirm it.',
  },
  paid: { label: 'Paid', next: 'Next: hand over the food, then mark it picked up.' },
  picked_up: { label: 'Picked up', next: 'This order is finished.' },
  cancelled: { label: 'Cancelled', next: 'This order was cancelled and its portions went back on sale.' },
}

export const weekLabel = ({ week_start, status }: WeekRow) =>
  `Week of ${formatLongDay(week_start)} (${status})`

// The question before an order is handed over, and the message after.
export const pickUp = ({ ref, name }: DropOrderDetails) => ({
  question: {
    title: `Mark ${ref} as picked up?`,
    text: 'This cannot be undone.',
    yes: 'Yes, picked up',
    icon: 'check' as const,
  },
  success: { title: 'Order picked up', text: `${name} has the food.` },
})

export const isWhole = (text: string) => /^\d+$/.test(text.trim())

export const listFood = (lines: OrderLine[]) => lines.map((line) => `${line.qty} × ${line.name}`).join(', ')

// Writes the email for where the order is now, ready for the owner to check and send.
export const orderEmail = (order: DropOrderDetails, business: string) => {
  const { ref, status, name, payment } = order
  const food = listFood(order.lines)
  const pickup = `${formatLongDay(order.pickup_day)}, ${order.pickup_window}, at ${order.pickup_address ?? 'Cranbourne'}`
  const total = formatMoney(order.total_cents)
  const texts: Record<OrderStatus, string> = {
    awaiting_payment:
      payment?.status === 'rejected'
        ? `We could not match your ${total} payment: ${payment.reject_reason}\n\nPlease check it and send your receipt number again here: ${window.location.origin}/drop/pay/${ref}`
        : `Your order is waiting for your ${total} payment. You can pay here: ${window.location.origin}/drop/pay/${ref}`,
    payment_submitted: `We are checking your ${total} payment.`,
    paid: `We have your ${total} payment, so your order is confirmed.\n\nOrder: ${food}\nPickup: ${pickup}`,
    picked_up: 'Thanks for your order. We hope you loved the food.',
    cancelled: 'Your order is cancelled.',
  }
  const body = `Hi ${name},\n\n${texts[status]}\n\n${business}`
  return `mailto:${order.email}?subject=${encodeURIComponent(`Your weekly drop order (${ref})`)}&body=${encodeURIComponent(body)}`
}
