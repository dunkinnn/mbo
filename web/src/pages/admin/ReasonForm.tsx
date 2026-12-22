import { useState } from 'react'
import { limits } from '../../../../shared/booking.ts'
import { buttonRow } from './styles.ts'

type Props = {
  open: string
  label: string
  submit: string
  busy: boolean
  onSend: (reason: string) => void
}

// Hides the reason box behind a button, so nothing is closed by one wrong tap.
function ReasonForm({ open, label, submit, busy, onSend }: Props) {
  const [shown, setShown] = useState(false)
  const [reason, setReason] = useState('')

  if (!shown)
    return (
      <button type="button" className="btn btn-danger" onClick={() => setShown(true)}>
        {open}
      </button>
    )

  return (
    <form
      className="grid flex-[1_1_100%] gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(reason)
      }}
    >
      <label className="fld">
        {label}
        <textarea
          rows={2}
          required
          autoFocus
          maxLength={limits.reason}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </label>
      <div className={buttonRow}>
        <button type="button" className="btn btn-plain" onClick={() => setShown(false)}>
          Go back
        </button>
        <button type="submit" className="btn btn-danger" disabled={busy || !reason.trim()}>
          {submit}
        </button>
      </div>
    </form>
  )
}

export default ReasonForm
