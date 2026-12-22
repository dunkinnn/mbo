import { useParams } from 'react-router'
import { canMoveBooking } from '../../../../shared/status.ts'
import { useApi } from '../../lib/api.ts'
import { formatDateTime, formatEventDate, formatMoney, formatTime } from '../../lib/format.ts'
import { useSite } from '../../lib/site.ts'
import AdminLayout from './AdminLayout.tsx'
import { customerEmail, type BookingDetails } from './bookings.ts'
import CheckPayment from './CheckPayment.tsx'
import ConfirmMenu from './ConfirmMenu.tsx'
import PrepList from './PrepList.tsx'
import Progress from './Progress.tsx'
import ReasonForm from './ReasonForm.tsx'
import Rows from './Rows.tsx'
import StatusBadge from './StatusBadge.tsx'
import { useAction } from './use-action.ts'

const paymentText = { submitted: 'To check', confirmed: 'Paid', rejected: 'Did not match' }

function Booking() {
  const ref = useParams().ref ?? ''
  const request = useApi<BookingDetails>(`/api/admin/bookings/${encodeURIComponent(ref)}`)
  const done = () => {
    request.reload()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  return (
    <AdminLayout request={request}>
      {request.data && <Details key={request.data.status} booking={request.data} onDone={done} />}
    </AdminLayout>
  )
}

function Details({ booking, onDone }: { booking: BookingDetails; onDone: () => void }) {
  const { name } = useSite()
  const { ref, status, guests, total_cents, deposit_cents } = booking
  const { busy, error, send } = useAction(onDone)
  const waiting = booking.payments.find((payment) => payment.status === 'submitted')
  const email = booking.email && customerEmail(booking, name)
  const place =
    booking.method === 'delivery'
      ? [booking.address, booking.suburb].filter(Boolean).join(', ')
      : 'Cranbourne'

  // A new request shows this first, so allergies are read before the menu is confirmed.
  const event = (
    <section className="panel">
      <h2>Event</h2>
      <Rows
        rows={[
          ['Occasion', booking.occasion],
          ['Date and time', `${formatEventDate(booking.event_date)} · ${formatTime(booking.serve_time)}`],
          ['Guests', String(guests)],
          [booking.method === 'delivery' ? 'Delivery to' : 'Pickup', place],
          ['Menu', booking.dishes.map((dish) => dish.name).join(', ')],
          ['Dietary notes', booking.dietary_notes ?? 'None'],
          ['Your reason', booking.owner_note],
        ]}
      />
    </section>
  )

  return (
    <>
      <div className="admin-title">
        <div>
          <h1>
            {ref} · {booking.occasion}, {guests} guests
          </h1>
          <p className="muted">Requested {formatDateTime(booking.created_at)}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="panel sheet">
        <Progress status={status} />

        <div className="booking-columns">
          <div>
            {status === 'requested' && (
              <>
                {event}
                <ConfirmMenu booking={booking} onDone={onDone} />
              </>
            )}
            {status === 'payment_submitted' && waiting && (
              <CheckPayment
                reference={ref}
                name={booking.name}
                payment={waiting}
                after="This moves the booking to Paid and booked."
                rejectNote="The customer sees this in the email."
                onDone={onDone}
              />
            )}
            {status === 'quoted' && email && (
              <section className="panel">
                <h2>Email the deposit details</h2>
                <p>
                  This opens your email app with the {formatMoney(deposit_cents)} deposit, your PayID and the
                  payment link already written. Check it, then press send.
                </p>
                <div className="actions">
                  <a href={email} className="btn btn-main">
                    Email deposit details
                  </a>
                </div>
              </section>
            )}

            {status === 'booked' && (
              <section className="panel">
                <PrepList reference={ref} saved={booking.prep} />
              </section>
            )}

            {status !== 'requested' && event}

            {booking.payments.length > 0 && (
              <section className="panel">
                <h2>Payments</h2>
                <Rows
                  rows={booking.payments.map((payment) => [
                    `Deposit · receipt ${payment.receipt_no}`,
                    `${paymentText[payment.status]} · ${formatMoney(payment.amount_cents)}`,
                  ])}
                />
              </section>
            )}

            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <div className="actions">
              {/* A new request is declined in the menu panel instead. */}
              {status !== 'requested' && canMoveBooking(status, 'cancelled') && (
                <ReasonForm
                  open="Cancel booking"
                  label="Why is it cancelled? The customer sees this in the email. Send any refund in your bank app."
                  submit="Cancel booking"
                  busy={busy}
                  onSend={(reason) => send(`/bookings/${ref}/cancel`, { reason })}
                />
              )}
              {status === 'booked' && (
                <button
                  type="button"
                  className="btn btn-main"
                  disabled={busy}
                  onClick={() => send(`/bookings/${ref}/complete`)}
                >
                  {busy ? 'Saving...' : 'Mark event completed'}
                </button>
              )}
            </div>
          </div>

          <div>
            <section className="panel">
              <h2>Customer</h2>
              <Rows
                rows={[
                  ['Name', booking.name],
                  ['Mobile', booking.phone],
                  ['Email', booking.email],
                  ['Instagram', booking.instagram && `@${booking.instagram}`],
                  ['Suburb', booking.suburb],
                  ['Other bookings', booking.other_bookings ? String(booking.other_bookings) : 'None'],
                ]}
              />
              <div className="contact-buttons">
                {email && (
                  <a href={email} className="btn btn-plain">
                    Email customer
                  </a>
                )}
                <a href={`tel:${booking.phone.replaceAll(' ', '')}`} className="btn btn-plain">
                  Call
                </a>
              </div>
            </section>

            <section className="panel">
              <h2>Total</h2>
              <p className="booking-total">{formatMoney(total_cents)}</p>
              <Rows
                rows={[
                  ['Price', `${guests} × ${formatMoney(booking.price_per_head_cents)}`],
                  ['Deposit', deposit_cents ? formatMoney(deposit_cents) : 'Not set yet'],
                  ['Balance on the day', deposit_cents ? formatMoney(total_cents - deposit_cents) : null],
                ]}
              />
            </section>
          </div>
        </div>
      </div>
    </>
  )
}

export default Booking
