import { useState } from 'react'
import { Link } from 'react-router'
import Icon from '../../components/Icon.tsx'
import type { Tier } from '../../lib/api.ts'
import { formatMoney } from '../../lib/format.ts'

const MAX_GUESTS = 150
const STEP = 5

const tierLabel = (tier: Tier) =>
  tier.max_guests ? `${tier.min_guests}–${tier.max_guests}` : `${tier.min_guests}+`

function QuoteCalculator({ tiers }: { tiers: Tier[] }) {
  const minGuests = tiers[0].min_guests
  const [guests, setGuests] = useState(Math.max(40, minGuests))
  const current = tiers.findLast((tier) => guests >= tier.min_guests) ?? tiers[0]
  const price = current.price_per_head_cents

  const changeGuests = (count: number) =>
    setGuests(Math.min(MAX_GUESTS, Math.max(minGuests, count)))

  return (
    <>
      <ul className="ladder" aria-label="Price per head by guest count">
        {tiers.map((tier) => (
          <li key={tier.id} className={tier === current ? 'on' : undefined}>
            <span
              className="ladder-bar display"
              style={{ '--price': tier.price_per_head_cents / 100 }}
            >
              {formatMoney(tier.price_per_head_cents)}
            </span>
            <span className="ladder-label">{tierLabel(tier)} guests</span>
            <span className="ladder-note">{tier === current && 'YOUR PRICE'}</span>
          </li>
        ))}
      </ul>

      <div className="quote-card">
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

        <div className="quote-total" aria-live="polite">
          <div>
            <strong>Estimated total</strong>
            <span>
              {guests} guests × {formatMoney(price)} per head
            </span>
          </div>
          <span className="display">{formatMoney(guests * price)}</span>
        </div>

        <Link to="/book/1" className="button button-ink">
          Continue to booking
          <Icon name="arrow" size={18} strokeWidth={2.5} />
        </Link>
        <small className="quote-note">Includes [menu package from MBO]. Takes about 2 minutes.</small>
      </div>
    </>
  )
}

export default QuoteCalculator
