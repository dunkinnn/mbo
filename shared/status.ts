export type BookingStatus =
  | 'requested'
  | 'quoted'
  | 'payment_submitted'
  | 'booked'
  | 'completed'
  | 'declined'
  | 'cancelled'

export type OrderStatus = 'awaiting_payment' | 'payment_submitted' | 'paid' | 'picked_up' | 'cancelled'

// The API returns 409 for any move not listed here.
export const bookingMoves: Record<BookingStatus, readonly BookingStatus[]> = {
  requested: ['quoted', 'declined', 'cancelled'],
  quoted: ['payment_submitted', 'cancelled'],
  payment_submitted: ['booked', 'quoted', 'cancelled'],
  booked: ['completed', 'cancelled'],
  completed: [],
  declined: [],
  cancelled: [],
}

export const orderMoves: Record<OrderStatus, readonly OrderStatus[]> = {
  awaiting_payment: ['payment_submitted', 'cancelled'],
  payment_submitted: ['paid', 'awaiting_payment', 'cancelled'],
  paid: ['picked_up', 'cancelled'],
  picked_up: [],
  cancelled: [],
}

export const canMoveBooking = (from: BookingStatus, to: BookingStatus) => bookingMoves[from].includes(to)

export const canMoveOrder = (from: OrderStatus, to: OrderStatus) => orderMoves[from].includes(to)
