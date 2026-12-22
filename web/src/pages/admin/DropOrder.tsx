import { useState } from 'react'
import { useParams } from 'react-router'
import { canMoveOrder } from '../../../../shared/status.ts'
import { useApi } from '../../lib/api.ts'
import { formatDateTime, formatLongDay, formatMoney } from '../../lib/format.ts'
import { useSite } from '../../lib/site.ts'
import AdminLayout from './AdminLayout.tsx'
import Card from './Card.tsx'
import CheckPayment from './CheckPayment.tsx'
import CustomerCard from './CustomerCard.tsx'
import { orderEmail, orderText, type DropOrderDetails } from './drop.ts'
import Facts from './Facts.tsx'
import PageTitle from './PageTitle.tsx'
import Rows from './Rows.tsx'
import StatusBadge from './StatusBadge.tsx'
import { buttonRow, cardGroup, columns, stack } from './styles.ts'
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
      <PageTitle
        title={order.name}
        badge={<StatusBadge status={status} />}
        note={`${ref} · Ordered ${formatDateTime(order.created_at)}`}
      />
      <p className="rounded-2xl bg-blue-soft px-5 py-3.5">
        {status === 'awaiting_payment' && payment
          ? 'The last payment did not match. Call the customer, so they can send it again within 2 hours.'
          : orderText[status].next}
      </p>

      <div className={cardGroup}>
        <div className={columns}>
          <div className={stack}>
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
            <Card title="Order">
              <Facts
                rows={[
                  ['Pickup', `${formatLongDay(order.pickup_day)} · ${order.pickup_window}`],
                  ['Last payment', payment && `${paymentText[payment.status]} · receipt ${payment.receipt_no}`],
                  ['What did not match', payment?.reject_reason ?? null],
                ]}
              />
              <div>
                <Rows
                  rows={order.lines.map((line) => [
                    `${line.qty} × ${line.name}`,
                    formatMoney(line.qty * line.price_cents),
                  ])}
                />
                <p className="mt-2.5 flex items-baseline justify-between gap-4 border-t border-line pt-3 font-semibold">
                  Total <strong className="text-2xl leading-tight tabular-nums">{formatMoney(order.total_cents)}</strong>
                </p>
              </div>
            </Card>
          </div>
          <CustomerCard
            name={order.name}
            phone={order.phone}
            email={order.email}
            mailto={order.email && orderEmail(order, name)}
          />
        </div>

        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        {cancelling ? (
          <div className="grid gap-4 p-2" role="group" aria-labelledby="cancel-title">
            <h2 id="cancel-title">Cancel this order?</h2>
            <p>
              The portions go back on sale. Call the customer to tell them, and send any refund in your
              bank app.
            </p>
            <div className={buttonRow}>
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
          </div>
        ) : (
          <div className={`${buttonRow} empty:hidden`}>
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
    </>
  )
}

export default DropOrder
