import { useState } from 'react'
import { apiUrl } from '../../lib/api.ts'
import { formatDateTime, formatMoney } from '../../lib/format.ts'
import type { Payment } from './bookings.ts'
import ReasonForm from './ReasonForm.tsx'
import { useAction } from './use-action.ts'

type Props = {
  reference: string
  name: string
  payment: Payment
  after: string
  rejectNote: string
  onDone: () => void
}

function CheckPayment({ reference, name, payment, after, rejectNote, onDone }: Props) {
  const amount = formatMoney(payment.amount_cents)
  const checks = [
    `I can see a ${amount} transfer in my bank app`,
    `The description says ${reference}`,
    `The sender name matches ${name}`,
  ]
  const screenshot = `${apiUrl}/api/admin/payments/${payment.id}/screenshot`
  const [ticked, setTicked] = useState<string[]>([])
  const { busy, error, send } = useAction(onDone)

  return (
    <section className="panel" aria-labelledby="payment-title">
      <h2 id="payment-title">Check the payment</h2>
      <p className="muted">The customer sent this on {formatDateTime(payment.created_at)}.</p>
      <dl className="look-for">
        <div>
          <dt>Look for this amount</dt>
          <dd>{amount}</dd>
        </div>
        <div>
          <dt>Description should say</dt>
          <dd>{reference}</dd>
        </div>
        <div>
          <dt>Their receipt no.</dt>
          <dd>{payment.receipt_no}</dd>
        </div>
      </dl>
      {payment.has_screenshot ? (
        <a href={screenshot} target="_blank" rel="noreferrer" className="receipt-shot">
          <img src={screenshot} alt="" />
          Open the customer's screenshot
        </a>
      ) : (
        <p className="muted">The customer did not add a screenshot.</p>
      )}
      <fieldset>
        <legend>Tick each one as you check</legend>
        {checks.map((check) => (
          <label key={check} className="tick">
            <input
              type="checkbox"
              checked={ticked.includes(check)}
              onChange={(e) =>
                setTicked(e.target.checked ? [...ticked, check] : ticked.filter((other) => other !== check))
              }
            />
            {check}
          </label>
        ))}
      </fieldset>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <ReasonForm
          open="Doesn't match"
          label={`What doesn't match? ${rejectNote}`}
          submit="Ask the customer to check"
          busy={busy}
          onSend={(reason) => send(`/payments/${payment.id}/reject`, { reason })}
        />
        <button
          type="button"
          className="btn btn-main"
          disabled={busy || ticked.length < checks.length}
          onClick={() => send(`/payments/${payment.id}/confirm`)}
        >
          {busy ? 'Saving...' : 'Confirm payment'}
        </button>
      </div>
      <p className="muted">Tick all three to confirm. {after}</p>
    </section>
  )
}

export default CheckPayment
