import { useState } from 'react'
import { useParams } from 'react-router'
import type { Method } from '../../../../shared/booking.ts'
import type { BookingStatus } from '../../../../shared/status.ts'
import FindByPhone from '../../components/checkout/FindByPhone.tsx'
import Outcome from '../../components/checkout/Outcome.tsx'
import PayPanel from '../../components/checkout/PayPanel.tsx'
import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import { email } from '../../lib/contact.ts'
import { formatEventDate, formatMoney, replyWithin } from '../../lib/format.ts'
import { emptyPayment, isPaymentReady, sendPayment } from '../../lib/payment.ts'
import BookingLayout from './BookingLayout.tsx'
import BookingSummary from './BookingSummary.tsx'
import { methodText } from './labels.ts'

type Booking = {
  status: BookingStatus
  guests: number
  occasion: string
  event_date: string
  method: Method
  price_per_head_cents: number
  total_cents: number
  deposit_cents: number
  receipt_no: string | null
  reject_reason: string | null
  owner_note: string | null
  pickup_address: string | null
  reply_hours: number | null
  payid: string
  payid_name: string
}

type Message = { icon: IconName; title: string; text: string; status: string }

const otherStatuses: Record<Exclude<BookingStatus, 'quoted' | 'payment_submitted'>, Message> = {
  declined: {
    icon: 'close',
    title: 'Request declined',
    text: `MBO could not take this booking. Email ${email.text} if you have a question.`,
    status: 'Declined',
  },
  cancelled: {
    icon: 'close',
    title: 'Booking cancelled',
    text: `This booking is no longer active. Email ${email.text} if that looks wrong.`,
    status: 'Cancelled',
  },
  requested: {
    icon: 'clock',
    title: 'Not ready yet',
    text: 'MBO is still checking your menu. You will get an email when it is time to pay your deposit.',
    status: 'Waiting for MBO to confirm',
  },
  booked: {
    icon: 'check',
    title: "You're booked",
    text: 'MBO has your deposit and your date is locked in.',
    status: 'Booked',
  },
  completed: {
    icon: 'check',
    title: 'All done',
    text: 'This event is finished. Thanks for booking with MBO!',
    status: 'Completed',
  },
}

function PayDeposit() {
  const bookingRef = (useParams().ref ?? '').toUpperCase()
  const [phone, setPhone] = useState('')
  const [booking, setBooking] = useState<Booking>()
  const [payment, setPayment] = useState(emptyPayment)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!booking)
    return (
      <FindByPhone<Booking>
        path={`/api/bookings/${bookingRef}`}
        title={`Booking ${bookingRef}`}
        text="Enter the mobile number you booked with to see your deposit."
        header="Pay your deposit"
        onFound={(found, foundPhone) => {
          setBooking(found)
          setPhone(foundPhone)
        }}
      />
    )

  const occasion = booking.occasion === 'Other' ? 'event' : booking.occasion.toLowerCase()
  const deposit = formatMoney(booking.deposit_cents)
  const event = `${booking.occasion} · ${booking.guests} guests · ${formatEventDate(booking.event_date)}`

  if (booking.status === 'payment_submitted')
    return (
      <Outcome
        title="Payment sent"
        rows={[
          ['Booking', bookingRef],
          ['Event', event],
          ['Your receipt no.', booking.receipt_no ?? '-'],
        ]}
        status="Waiting for MBO to check"
      >
        Thanks! MBO will check your {deposit} deposit and email you once your {occasion} is confirmed
        {booking.reply_hours && `, usually${replyWithin(booking.reply_hours)}`}.
      </Outcome>
    )

  if (booking.status !== 'quoted') {
    const other = otherStatuses[booking.status]
    return (
      <Outcome
        icon={other.icon}
        title={other.title}
        rows={[
          ['Booking', bookingRef],
          ['Event', event],
          ['Balance on the day', booking.status === 'booked' && formatMoney(booking.total_cents - booking.deposit_cents)],
          ['Pickup from', booking.method === 'pickup' && booking.pickup_address],
          ['Message from MBO', booking.owner_note],
        ]}
        status={other.status}
      >
        {other.text}
      </Outcome>
    )
  }

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      await sendPayment(`/api/bookings/${bookingRef}`, phone, payment)
      setBooking({ ...booking, status: 'payment_submitted', receipt_no: payment.receipt.trim() })
      window.scrollTo({ top: 0, behavior: 'instant' })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <BookingLayout
      step={6}
      heading="Pay your deposit"
      barLabel="Deposit to send"
      barAmount={deposit}
      cta="I've sent it"
      invalid={!isPaymentReady(payment)}
      error={error}
      busy={busy}
      onNext={send}
      summary={
        <BookingSummary
          rows={[
            ['Guests', `${booking.guests} × ${formatMoney(booking.price_per_head_cents)}`],
            ['Occasion', booking.occasion],
            ['Date', formatEventDate(booking.event_date)],
            ['Pickup or delivery', methodText[booking.method].label],
          ]}
          totalLabel="Catering total"
          total={formatMoney(booking.total_cents)}
          deposit={['Deposit to send', deposit]}
        />
      }
    >
      {(showErrors) => (
        <>
          {booking.reject_reason && (
            <p className="book-note" role="alert">
              <strong>MBO could not match your last payment.</strong> {booking.reject_reason} Check it in
              your bank app, then send the receipt number again.
            </p>
          )}
          <p className="pay-confirmed">
            <Icon name="check" size={24} strokeWidth={2.5} />
            <span>
              <strong>MBO confirmed your menu.</strong> Send your deposit by PayID to lock in your{' '}
              {occasion} for {booking.guests} guests.
            </span>
          </p>
          <dl className="pay-amounts">
            <div>
              <dt>Catering total</dt>
              <dd>{formatMoney(booking.total_cents)}</dd>
            </div>
            <div>
              <dt>Balance, due on the day</dt>
              <dd>{formatMoney(booking.total_cents - booking.deposit_cents)}</dd>
            </div>
            <div>
              <dt>Deposit to send</dt>
              <dd className="display">{deposit}</dd>
            </div>
          </dl>
          <PayPanel
            amount={deposit}
            reference={bookingRef}
            payid={booking.payid}
            payidName={booking.payid_name}
            payment={payment}
            showErrors={showErrors}
            onChange={(value) => {
              setPayment(value)
              setError('')
            }}
          />
        </>
      )}
    </BookingLayout>
  )
}

export default PayDeposit
