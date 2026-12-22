import { useState } from 'react'
import { useParams } from 'react-router'
import { canMoveOrder } from '../../../../shared/status.ts'
import { useApi } from '../../lib/api.ts'
import { formatDateTime, formatLongDay, formatMoney } from '../../lib/format.ts'
import { useSite } from '../../lib/site.ts'
import AdminLayout from './AdminLayout.tsx'
import CheckPayment from './CheckPayment.tsx'
import { orderEmail, orderText, type DropOrderDetails } from './drop.ts'
import Rows from './Rows.tsx'
import StatusBadge from './StatusBadge.tsx'
import { useAction } from './use-action.ts'

const paymentText = { submitted: 'To check', confirmed: 'Paid', rejected: 'Did not match' }

function DropOrder() {
  const ref = useParams().ref ?? ''
  const request = useApi<DropOrderDetails>(`/api/admin/orders/${encodeURIComponent(ref)}`)

  return (
    <AdminLayout request={request}>
      {request.data && (
        <Details key={request.data.status} order={request.data} onDone={request.reload} />
      )}
    </AdminLayout>
  )
}

function Details({ order, onDone }: { order: DropOrderDetails; onDone: () => void }) {
  const { ref, status, payment } = order
  const { busy, error, send } = useAction(onDone)
  const { name } = useSite()
  const [cancelling, setCancelling] = useState(false)

  return (
    <>
      <div className="admin-title">
        <div>
          <h1>
            {ref} · {order.name}
          </h1>
          <p className="muted">Ordered {formatDateTime(order.created_at)}</p>
        </div>
        <StatusBadge status={status} />
      </div>
      <div className="panel sheet">
        <p className="panel">
          {status === 'awaiting_payment' && payment
            ? 'The last payment did not match. Call the customer, so they can send it again within 2 hours.'
            : orderText[status].next}
        </p>

        <div className="booking-columns">
          <div>
            {status === 'payment_submitted' && payment && (
              <CheckPayment
                reference={ref}
                name={order.name}
                payment={payment}
                after="This moves the order to Paid."
                rejectNote="The customer sees this on their pay page and gets 2 more hours."
                onDone={onDone}
              />
            )}
            <section className="panel">
              <h2>Order</h2>
              <Rows
                rows={[
                  ...order.lines.map((line): [string, string] => [
                    `${line.qty} × ${line.name}`,
                    formatMoney(line.qty * line.price_cents),
                  ]),
                  ['Total', formatMoney(order.total_cents)],
                  ['Pickup', `${formatLongDay(order.pickup_day)} · ${order.pickup_window}`],
                  [
                    'Last payment',
                    payment && `${paymentText[payment.status]} · receipt ${payment.receipt_no}`,
                  ],
                  ['What did not match', payment?.reject_reason ?? null],
                ]}
              />
            </section>

            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            {cancelling ? (
              <section className="panel">
                <h2>Cancel this order?</h2>
                <p>
                  The portions go back on sale. Call the customer to tell them, and send any refund in your
                  bank app.
                </p>
                <div className="actions">
                  <button type="button" className="btn btn-plain" onClick={() => setCancelling(false)}>
                    Go back
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={busy}
                    onClick={() => send(`/orders/${ref}/cancel`)}
                  >
                    Yes, cancel it
                  </button>
                </div>
              </section>
            ) : (
              <div className="actions">
                {canMoveOrder(status, 'cancelled') && (
                  <button type="button" className="btn btn-danger" onClick={() => setCancelling(true)}>
                    Cancel order
                  </button>
                )}
                {status === 'paid' && (
                  <button
                    type="button"
                    className="btn btn-main"
                    disabled={busy}
                    onClick={() => send(`/orders/${ref}/picked-up`)}
                  >
                    {busy ? 'Saving...' : 'Mark picked up'}
                  </button>
                )}
              </div>
            )}
          </div>

          <section className="panel">
            <h2>Customer</h2>
            <Rows
              rows={[
                ['Name', order.name],
                ['Mobile', order.phone],
                ['Email', order.email],
              ]}
            />
            <div className="contact-buttons">
              {order.email && (
                <a href={orderEmail(order, name)} className="btn btn-plain">
                  Email customer
                </a>
              )}
              <a href={`tel:${order.phone.replaceAll(' ', '')}`} className="btn btn-plain">
                Call
              </a>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}

export default DropOrder
