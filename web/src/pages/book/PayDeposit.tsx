import { useState } from 'react'
import { useParams } from 'react-router'
import { cleanPhone, limits, type Method } from '../../../../shared/booking.ts'
import type { BookingStatus } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import { postApi } from '../../lib/api.ts'
import { contacts } from '../../lib/contact.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import BookingHeader from './BookingHeader.tsx'
import BookingLayout from './BookingLayout.tsx'
import BookingSummary from './BookingSummary.tsx'
import Field from './Field.tsx'
import Outcome from './Outcome.tsx'
import { methodText } from './labels.ts'
import './book.css'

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
  payid: string
  payid_name: string
}

type FindProps = { bookingRef: string; onFound: (booking: Booking, phone: string) => void }

function FindBooking({ bookingRef, onFound }: FindProps) {
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const find = async () => {
    if (!cleanPhone(phone)) return setError('enter a mobile number like 04xx xxx xxx.')
    setBusy(true)
    try {
      onFound(await postApi<Booking>(`/api/bookings/${bookingRef}/lookup`, { phone }), phone)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="book">
      <BookingHeader title="Pay your deposit" />
      <main className="outcome">
        <h1 className="display">Booking {bookingRef}</h1>
        <p>Enter the mobile number you booked with to see your deposit.</p>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            find()
          }}
        >
          <Field
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            placeholder="04xx xxx xxx"
            maxLength={limits.phone}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value)
              setError('')
            }}
            error={error}
          />
          <button type="submit" className="button button-blue" disabled={busy}>
            {busy ? 'Checking...' : 'Continue'}
          </button>
        </form>
      </main>
    </div>
  )
}

type CopyRowProps = { label: string; value: string; note?: string }

function CopyRow({ label, value, note }: CopyRowProps) {
  const [message, setMessage] = useState('')

  const copy = () =>
    navigator.clipboard.writeText(value).then(
      () => setMessage('Copied'),
      () => setMessage('Could not copy, please type it in'),
    )

  return (
    <div className="copy-row">
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
        <small role="status">{message}</small>
      </div>
      <button type="button" aria-label={`Copy ${label}`} onClick={copy}>
        Copy
      </button>
    </div>
  )
}

type Message = { icon: IconName; title: string; text: string; status: string }

const closed: Message = {
  icon: 'close',
  title: 'Booking closed',
  text: `This booking is no longer active. Email ${contacts[0].text} if that looks wrong.`,
  status: 'Closed',
}

const otherStatuses: Partial<Record<BookingStatus, Message>> = {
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
  const [receipt, setReceipt] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!booking)
    return (
      <FindBooking
        bookingRef={bookingRef}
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
        Thanks! MBO will check your {deposit} deposit and email you once your {occasion} is confirmed,
        usually within [2 hours].
      </Outcome>
    )

  if (booking.status !== 'quoted') {
    const other = otherStatuses[booking.status] ?? closed
    return (
      <Outcome
        icon={other.icon}
        title={other.title}
        rows={[
          ['Booking', bookingRef],
          ['Event', event],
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
      await postApi(`/api/bookings/${bookingRef}/payment`, { phone, receipt_no: receipt })
      setBooking({ ...booking, status: 'payment_submitted', receipt_no: receipt.trim() })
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
      invalid={!receipt.trim()}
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
          <div className="pay-grid">
            <div className="payid">
              <div className="payid-title">
                <strong>Pay by PayID</strong>
                <span>No fees</span>
              </div>
              <p>
                In your banking app, choose Pay to PayID and send {deposit} to this mobile number.
              </p>
              <CopyRow
                label="PayID (mobile)"
                value={booking.payid}
                note={`Name: ${booking.payid_name}`}
              />
              <CopyRow label="Put this in the description" value={bookingRef} />
            </div>
            <Field
              label="Receipt or transaction number from your bank"
              hint="required"
              autoComplete="off"
              placeholder="e.g. 8XK2 29QA"
              help="It's on your bank's payment confirmation. MBO uses it to match your payment."
              maxLength={limits.receipt_no}
              value={receipt}
              onChange={(e) => {
                setReceipt(e.target.value)
                setError('')
              }}
              error={
                showErrors && !receipt.trim() && 'enter the receipt number so MBO can find your payment.'
              }
            />
          </div>
        </>
      )}
    </BookingLayout>
  )
}

export default PayDeposit
