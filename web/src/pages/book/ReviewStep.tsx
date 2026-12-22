import { Link } from 'react-router'
import type { Dish, Tier } from '../../lib/api.ts'
import type { Draft } from '../../lib/booking-draft.ts'
import { formatEventDate, formatMoney, formatTime, replyTime } from '../../lib/format.ts'
import { methodText } from './labels.ts'

type Props = {
  draft: Draft
  tier: Tier
  mains: Dish[]
  sides: Dish[]
  depositPercent: string
  replyHours: number | null
}

const names = (dishes: Dish[]) => dishes.map((dish) => dish.name).join(', ')

function ReviewStep({ draft, tier, mains, sides, depositPercent, replyHours }: Props) {
  const rows = [
    {
      label: 'Guests',
      lines: [`${draft.guests} × ${formatMoney(tier.price_per_head_cents)} per head`],
    },
    { label: 'Mains & sides', lines: [`${names(mains)} · ${names(sides)}`] },
    {
      label: 'Event',
      lines: [
        `${draft.occasion} · ${formatEventDate(draft.event_date)}, ${formatTime(draft.serve_time)} · ${methodText[draft.method].label}`,
        draft.method === 'delivery' && draft.address,
      ],
    },
    {
      label: 'Contact',
      lines: [
        `${draft.name} · ${draft.phone}`,
        [draft.email, draft.instagram, draft.suburb].filter(Boolean).join(' · '),
        draft.dietary_notes,
      ],
    },
  ]

  return (
    <>
      <dl className="review">
        {rows.map((row, index) => (
          <div key={row.label}>
            <div>
              <dt>{row.label}</dt>
              {row.lines.map((line) => line && <dd key={line}>{line}</dd>)}
            </div>
            <Link to={`/book/${index + 1}`} className="button button-outline">
              Edit<span className="visually-hidden"> {row.label}</span>
            </Link>
          </div>
        ))}
      </dl>
      <p className="book-note">
        Nothing is charged yet. MBO checks your request and emails you within {replyTime(replyHours)} to confirm
        the menu. You then pay a {depositPercent} deposit to lock in the date.
      </p>
    </>
  )
}

export default ReviewStep
