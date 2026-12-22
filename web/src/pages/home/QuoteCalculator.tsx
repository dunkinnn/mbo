import { useState } from 'react'
import { Link } from 'react-router'
import GuestPicker from '../../components/GuestPicker.tsx'
import Icon from '../../components/Icon.tsx'
import type { Tier } from '../../lib/api.ts'
import { loadDraft, saveDraft } from '../../lib/booking-draft.ts'
import { formatMoney } from '../../lib/format.ts'
import { tierFor, tierLabel } from '../../lib/tiers.ts'

function QuoteCalculator({ tiers }: { tiers: Tier[] }) {
  const [guests, setGuests] = useState(Math.max(40, tiers[0].min_guests))
  const current = tierFor(tiers, guests)
  const price = current.price_per_head_cents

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
        <GuestPicker tiers={tiers} guests={guests} onChange={setGuests} />

        <div className="quote-total" aria-live="polite">
          <div>
            <strong>Estimated total</strong>
            <span>
              {guests} guests × {formatMoney(price)} per head
            </span>
          </div>
          <span className="display">{formatMoney(guests * price)}</span>
        </div>

        <Link
          to="/book/1"
          className="button button-ink"
          onClick={() => saveDraft({ ...loadDraft(), guests })}
        >
          Continue to booking
          <Icon name="arrow" size={18} strokeWidth={2.5} />
        </Link>
        <small className="quote-note">
          Includes {current.mains_allowed} mains and {current.sides_allowed} sides. Takes about 2 minutes.
        </small>
      </div>
    </>
  )
}

export default QuoteCalculator
