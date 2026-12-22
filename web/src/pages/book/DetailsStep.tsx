import { cleanPhone, isEmail, limits } from '../../../../shared/booking.ts'
import type { Draft } from '../../lib/booking-draft.ts'
import Field from '../../components/checkout/Field.tsx'

type Props = {
  draft: Draft
  showErrors: boolean
  onChange: (changes: Partial<Draft>) => void
}

function DetailsStep({ draft, showErrors, onChange }: Props) {
  return (
    <>
      <p className="book-hint">
        We'll email your booking details and call you if we need to check anything. Fields marked
        required must be filled in.
      </p>
      <div className="field-grid">
        <Field
          label="Full name"
          hint="required"
          autoComplete="name"
          maxLength={limits.name}
          value={draft.name}
          onChange={(e) => onChange({ name: e.target.value })}
          error={showErrors && !draft.name.trim() && "enter your name so we know who's booking."}
        />
        <Field
          label="Mobile number"
          hint="required"
          type="tel"
          autoComplete="tel"
          placeholder="04xx xxx xxx"
          maxLength={limits.phone}
          value={draft.phone}
          onChange={(e) => onChange({ phone: e.target.value })}
          error={showErrors && !cleanPhone(draft.phone) && 'enter a mobile number like 04xx xxx xxx.'}
        />
        <Field
          label="Email"
          hint="required"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          maxLength={limits.email}
          value={draft.email}
          onChange={(e) => onChange({ email: e.target.value })}
          error={
            showErrors &&
            !isEmail(draft.email.trim()) &&
            'enter an email like name@example.com so we can send your booking details.'
          }
        />
        <Field
          label="Instagram"
          hint="optional"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="@yourhandle"
          help="Only if you're happy for MBO to message you or tag your event."
          maxLength={limits.instagram}
          value={draft.instagram}
          onChange={(e) => onChange({ instagram: e.target.value })}
        />
        <Field
          label="Suburb"
          hint="optional"
          autoComplete="address-level2"
          placeholder="e.g. Cranbourne North"
          maxLength={limits.suburb}
          value={draft.suburb}
          onChange={(e) => onChange({ suburb: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="notes">
          Dietary needs or notes <span>(optional)</span>
        </label>
        <textarea
          id="notes"
          rows={3}
          placeholder="Allergies, kids' portions, anything else"
          maxLength={limits.dietary_notes}
          value={draft.dietary_notes}
          onChange={(e) => onChange({ dietary_notes: e.target.value })}
        />
      </div>
    </>
  )
}

export default DetailsStep
