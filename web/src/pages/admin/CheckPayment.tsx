import { useState } from 'react'
import { apiUrl } from '../../lib/api.ts'
import { formatDateTime, formatMoney } from '../../lib/format.ts'
import type { Payment } from './bookings.ts'
import Card from './Card.tsx'
import ReasonForm from './ReasonForm.tsx'
import { buttonRow, checkbox, choice } from './styles.ts'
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
    <Card title="Check the payment" note={`The customer sent this on ${formatDateTime(payment.created_at)}.`}>
      <dl className="flex flex-wrap gap-px overflow-hidden rounded-xl border border-line bg-line">
        <div className="flex-1 basis-40 bg-cream px-4 py-3">
          <dt className="text-sm text-muted">Look for this amount</dt>
          <dd className="text-xl font-bold wrap-anywhere">{amount}</dd>
        </div>
        <div className="flex-1 basis-40 bg-cream px-4 py-3">
          <dt className="text-sm text-muted">Description should say</dt>
          <dd className="text-xl font-bold wrap-anywhere">{reference}</dd>
        </div>
        <div className="flex-1 basis-40 bg-cream px-4 py-3">
          <dt className="text-sm text-muted">Their receipt no.</dt>
          <dd className="text-xl font-bold wrap-anywhere">{payment.receipt_no}</dd>
        </div>
      </dl>
      {payment.has_screenshot ? (
        <a href={screenshot} target="_blank" rel="noreferrer" className="grid justify-items-start gap-2 font-semibold">
          <img src={screenshot} alt="" className="max-h-80 max-w-full rounded-xl border border-line" />
          Open the customer's screenshot
        </a>
      ) : (
        <p className="text-sm text-muted">The customer did not add a screenshot.</p>
      )}
      <fieldset className="grid gap-2">
        <legend className="mb-2">Tick each one as you check</legend>
        {checks.map((check) => (
          <label key={check} className={choice}>
            <input
              type="checkbox"
              className={checkbox}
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
      <p className="text-sm text-muted">Tick all three to confirm. {after}</p>
      <div className={buttonRow}>
        <ReasonForm
          open="Doesn't match"
          label={`What doesn't match? ${rejectNote}`}
          submit="Ask the customer to check"
          busy={busy}
          onSend={(reason) => 
            send(`/payments/${payment.id}/reject`, { reason }, {
              title: 'Payment marked as not matching',
              text: rejectNote,
            })
          }
        />
        <button
          type="button"
          className="btn btn-main"
          disabled={busy || ticked.length < checks.length}
          onClick={() =>
            send(`/payments/${payment.id}/confirm`, {}, {
              title: 'Payment confirmed',
              text: `${amount} from ${name}`,
            })
          }
        >
          {busy ? 'Saving...' : 'Confirm payment'}
        </button>
      </div>
    </Card>
  )
}

export default CheckPayment
