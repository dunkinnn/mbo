import { useParams } from 'react-router'
import { canMoveBooking } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import { useApi } from '../../lib/api.ts'
import { formatDateTime, formatEventDate, formatMoney, formatTime } from '../../lib/format.ts'
import { useSite } from '../../lib/site.ts'
import AdminLayout from './AdminLayout.tsx'
import Card from './Card.tsx'
import { customerEmail, type BookingDetails } from './bookings.ts'
import CheckPayment from './CheckPayment.tsx'
import ConfirmMenu from './ConfirmMenu.tsx'
import CustomerCard from './CustomerCard.tsx'
import Facts from './Facts.tsx'
import { useModal } from './modal.ts'
import PageTitle from './PageTitle.tsx'
import PrepList from './PrepList.tsx'
import Progress from './Progress.tsx'
import ReasonForm from './ReasonForm.tsx'
import Rows from './Rows.tsx'
import StatusBadge from './StatusBadge.tsx'
import { buttonRow, card, columns, stack } from './styles.ts'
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
  const { ask } = useModal()
  const waiting = booking.payments.find((payment) => payment.status === 'submitted')
  const email = booking.email && customerEmail(booking, name)
  const complete = async () => {
    const sure = await ask({
      title: 'Mark this event completed?',
      text: 'This cannot be undone.',
      yes: 'Yes, completed',
      icon: 'check',
    })
    if (sure) send(`/bookings/${ref}/complete`, {}, { title: 'Event completed' })
  }
  const place =
    booking.method === 'delivery'
      ? [booking.address, booking.suburb].filter(Boolean).join(', ')
      : 'Cranbourne'

  // A new request shows this first, so allergies are read before the menu is confirmed.
  const event = (
    <Card title="Event">
      <Facts
        rows={[
          ['Date and time', `${formatEventDate(booking.event_date)} · ${formatTime(booking.serve_time)}`],
          [booking.method === 'delivery' ? 'Delivery to' : 'Pickup', place],
          ['Menu', booking.dishes.map((dish) => dish.name).join('\n')],
          ['Dietary notes', booking.dietary_notes ?? 'None'],
          ['Your reason', booking.owner_note],
        ]}
      />
    </Card>
  )

  return (
    <>
      <PageTitle
        title={`${booking.occasion}, ${guests} guests`}
        badge={<StatusBadge status={status} />}
        note={`${ref} · Requested ${formatDateTime(booking.created_at)}`}
      />

      <Progress status={status} />

      <div className={columns}>
        <div className={stack}>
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
            <Card title="Email the deposit details">
              <p>
                This opens your email app with the {formatMoney(deposit_cents)} deposit, your PayID and the
                payment link already written. Check it, then press send.
              </p>
              <div className={buttonRow}>
                <a href={email} className="btn btn-main gap-2">
                  <Icon name="mail" size={18} />
                  Email deposit details
                </a>
              </div>
            </Card>
          )}

          {status === 'booked' && (
            <section className={`${card} p-5`}>
              <PrepList reference={ref} saved={booking.prep} heading="h2" />
            </section>
          )}

          {status !== 'requested' && event}

          {booking.payments.length > 0 && (
            <Card title="Payments">
              <Rows
                rows={booking.payments.map((payment) => [
                  `Deposit · receipt ${payment.receipt_no}`,
                  `${paymentText[payment.status]} · ${formatMoney(payment.amount_cents)}`,
                ])}
              />
            </Card>
          )}

          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          <div className={buttonRow}>
            {/* A new request is declined in the menu panel instead. */}
            {status !== 'requested' && canMoveBooking(status, 'cancelled') && (
              <ReasonForm
                open="Cancel booking"
                label="Why is it cancelled? The customer sees this in the email. Send any refund in your bank app."
                submit="Cancel booking"
                busy={busy}
                onSend={(reason) => 
                  send(`/bookings/${ref}/cancel`, { reason }, {
                    title: 'Booking cancelled',
                    text: 'Email the customer to tell them.',
                  })
                }
              />
            )}
            {status === 'booked' && (
              <button
                type="button"
                className="btn btn-main"
                disabled={busy}
                onClick={complete}
              >
                {busy ? 'Saving...' : 'Mark event completed'}
              </button>
            )}
          </div>
        </div>

        <div className={stack}>
          <Card title="Total">
            <p className="text-3xl leading-none font-bold tracking-tight tabular-nums">{formatMoney(total_cents)}</p>
            <Rows
              rows={[
                ['Price', `${guests} × ${formatMoney(booking.price_per_head_cents)}`],
                ['Deposit', deposit_cents ? formatMoney(deposit_cents) : 'Not set yet'],
                ['Balance on the day', deposit_cents ? formatMoney(total_cents - deposit_cents) : null],
              ]}
            />
          </Card>
          <CustomerCard
            name={booking.name}
            phone={booking.phone}
            email={booking.email}
            mailto={email || null}
            rows={[
              ['Instagram', booking.instagram && `@${booking.instagram}`],
              ['Suburb', booking.suburb],
              ['Other bookings', booking.other_bookings ? String(booking.other_bookings) : 'None'],
            ]}
          />
        </div>
      </div>
    </>
  )
}

export default Booking
