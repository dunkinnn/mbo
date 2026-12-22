import { MAX_GUESTS } from '../../../shared/booking.ts'
import type { Tier } from '../lib/api.ts'
import { formatMoney } from '../lib/format.ts'
import { tierFor, tierLabel } from '../lib/tiers.ts'
import './guest-picker.css'

const STEP = 5

type Props = { tiers: Tier[]; guests: number; onChange: (guests: number) => void }

function GuestPicker({ tiers, guests, onChange }: Props) {
  const minGuests = tiers[0].min_guests
  const current = tierFor(tiers, guests)

  const changeGuests = (count: number) =>
    onChange(Math.min(MAX_GUESTS, Math.max(minGuests, count)))

  return (
    <div className="guest-picker">
      <div className="guest-stepper">
        <button
          type="button"
          aria-label="5 fewer guests"
          disabled={guests <= minGuests}
          onClick={() => changeGuests(guests - STEP)}
        >
          −
        </button>
        <div>
          <span className="guest-count display" aria-live="polite">
            {guests}
          </span>
          <span className="guest-label">guests</span>
        </div>
        <button
          type="button"
          className="more"
          aria-label="5 more guests"
          disabled={guests >= MAX_GUESTS}
          onClick={() => changeGuests(guests + STEP)}
        >
          +
        </button>
      </div>

      <div>
        <label htmlFor="guests">
          Or drag to your number{' '}
          <span>
            ({minGuests} to {MAX_GUESTS} guests)
          </span>
        </label>
        <input
          id="guests"
          type="range"
          min={minGuests}
          max={MAX_GUESTS}
          step={STEP}
          value={guests}
          onChange={(e) => changeGuests(Number(e.target.value))}
        />
      </div>

      <fieldset>
        <legend>Price per head</legend>
        <div className="tier-buttons">
          {tiers.map((tier) => (
            <button
              key={tier.id}
              type="button"
              aria-pressed={tier === current}
              onClick={() => changeGuests(tier.min_guests)}
            >
              <strong>{formatMoney(tier.price_per_head_cents)}</strong>
              <span>{tierLabel(tier)}</span>
              <small>Selected</small>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

export default GuestPicker
