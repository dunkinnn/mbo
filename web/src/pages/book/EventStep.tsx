import { limits, methods, occasions } from '../../../../shared/booking.ts'
import type { Draft } from '../../lib/booking-draft.ts'
import { formatEventDate } from '../../lib/format.ts'
import Field from '../../components/checkout/Field.tsx'
import { methodText } from './labels.ts'

type Props = {
  draft: Draft
  earliest: string
  deliveryInfo: string | null
  showErrors: boolean
  onChange: (changes: Partial<Draft>) => void
}

function EventStep({ draft, earliest, deliveryInfo, showErrors, onChange }: Props) {
  const dateError = !draft.event_date
    ? 'choose the date of your event.'
    : draft.event_date < earliest && `choose ${formatEventDate(earliest)} or later.`

  return (
    <>
      <div className="field-grid">
        <Field
          label="Event date"
          hint="required"
          type="date"
          min={earliest}
          value={draft.event_date}
          onChange={(e) => onChange({ event_date: e.target.value })}
          error={showErrors && dateError}
        />
        <Field
          label="Serving time"
          hint="required"
          type="time"
          value={draft.serve_time}
          onChange={(e) => onChange({ serve_time: e.target.value })}
          error={showErrors && !draft.serve_time && 'choose a serving time.'}
        />
      </div>
      <fieldset>
        <legend>Occasion</legend>
        <div className="option-grid">
          {occasions.map((occasion) => (
            <label key={occasion} className="option">
              <input
                type="radio"
                name="occasion"
                checked={draft.occasion === occasion}
                onChange={() => onChange({ occasion })}
              />
              {occasion}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Pickup or delivery</legend>
        <div className="option-grid">
          {methods.map((method) => (
            <label key={method} className="option">
              <input
                type="radio"
                name="method"
                checked={draft.method === method}
                onChange={() => onChange({ method })}
              />
              <span>
                {methodText[method].label}
                <small>{(method === 'delivery' && deliveryInfo) || methodText[method].note}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {draft.method === 'delivery' && (
        <Field
          label="Delivery address"
          hint="required"
          autoComplete="street-address"
          placeholder="Street number, street and suburb"
          maxLength={limits.address}
          value={draft.address}
          onChange={(e) => onChange({ address: e.target.value })}
          error={showErrors && !draft.address.trim() && 'enter the delivery address.'}
        />
      )}
    </>
  )
}

export default EventStep
