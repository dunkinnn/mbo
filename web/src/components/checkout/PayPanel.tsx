import { useState } from 'react'
import { limits } from '../../../../shared/booking.ts'
import { imageTypes } from '../../../../shared/image.ts'
import { screenshotProblem, type PaymentForm } from '../../lib/payment.ts'
import Field from './Field.tsx'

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

type Props = {
  amount: string
  reference: string
  payid: string
  payidName: string
  payment: PaymentForm
  showErrors: boolean
  onChange: (payment: PaymentForm) => void
}

function PayPanel({ amount, reference, payid, payidName, payment, showErrors, onChange }: Props) {
  return (
    <div className="pay-grid">
      <div className="payid">
        <div className="payid-title">
          <strong>Pay by PayID</strong>
          <span>No fees</span>
        </div>
        <p>In your banking app, choose Pay to PayID and send {amount} to this mobile number.</p>
        <CopyRow label="PayID (mobile)" value={payid} note={`Name: ${payidName}`} />
        <CopyRow label="Put this in the description" value={reference} />
      </div>
      <div className="pay-fields">
        <Field
          label="Receipt or transaction number from your bank"
          hint="required"
          autoComplete="off"
          placeholder="e.g. 8XK2 29QA"
          help="It's on your bank's payment confirmation. MBO uses it to match your payment."
          maxLength={limits.receipt_no}
          value={payment.receipt}
          onChange={(e) => onChange({ ...payment, receipt: e.target.value })}
          error={
            showErrors && !payment.receipt.trim() && 'enter the receipt number so MBO can find your payment.'
          }
        />
        <Field
          label="Screenshot of the receipt"
          hint="required"
          type="file"
          accept={imageTypes.join()}
          help="Only MBO can see it. Hide your balance and account number first."
          onChange={(e) => onChange({ ...payment, screenshot: e.target.files?.[0] ?? null })}
          error={
            showErrors && !payment.screenshot
              ? 'add a screenshot of your receipt.'
              : screenshotProblem(payment.screenshot)
          }
        />
      </div>
    </div>
  )
}

export default PayPanel
