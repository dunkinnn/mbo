import { useState } from 'react'
import { limits } from '../../../../shared/booking.ts'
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
  receipt: string
  showErrors: boolean
  onChange: (receipt: string) => void
}

function PayPanel({ amount, reference, payid, payidName, receipt, showErrors, onChange }: Props) {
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
      <Field
        label="Receipt or transaction number from your bank"
        hint="required"
        autoComplete="off"
        placeholder="e.g. 8XK2 29QA"
        help="It's on your bank's payment confirmation. MBO uses it to match your payment."
        maxLength={limits.receipt_no}
        value={receipt}
        onChange={(e) => onChange(e.target.value)}
        error={
          showErrors && !receipt.trim() && 'enter the receipt number so MBO can find your payment.'
        }
      />
    </div>
  )
}

export default PayPanel
