import { Link } from 'react-router'
import { isLow, photoSrc, stockText, type Drop, type DropItem } from '../../lib/api.ts'
import { formatCutoff, formatDays, formatMoney } from '../../lib/format.ts'

type ItemProps = { item: DropItem; qty: number; onChange: (qty: number) => void }

function Item({ item, qty, onChange }: ItemProps) {
  const badge = item.sold_out ? 'order-badge out' : isLow(item) ? 'order-badge low' : 'order-badge'

  return (
    <article className={item.sold_out ? 'order-item out' : 'order-item'}>
      {item.photo_url ? (
        <img src={photoSrc(item.photo_url)} alt="" />
      ) : (
        <div className="photo-slot">{item.name} photo</div>
      )}
      <span className={badge}>{stockText(item)}</span>
      <div className="order-item-text">
        <h2>{item.name}</h2>
        <p>{item.description}</p>
        <div className="order-item-price">
          <strong>{formatMoney(item.price_cents)}</strong>
          {item.sold_out ? (
            <span className="order-gone">Sold out</span>
          ) : (
            <div className="order-qty">
              <button
                type="button"
                aria-label={`Remove one ${item.name}`}
                disabled={qty === 0}
                onClick={() => onChange(qty - 1)}
              >
                −
              </button>
              <span aria-live="polite">{qty}</span>
              <button
                type="button"
                className="more"
                aria-label={`Add one ${item.name}`}
                disabled={qty >= item.left}
                onClick={() => onChange(qty + 1)}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

type Props = {
  drop: Drop
  day: string
  quantities: Record<number, number>
  onDay: (day: string) => void
  onQuantity: (id: number, qty: number) => void
}

function MenuStep({ drop, day, quantities, onDay, onQuantity }: Props) {
  return (
    <>
      <p>Same menu all week. Pre-orders close {formatCutoff(drop.cutoff_at)}.</p>
      <fieldset>
        <legend>Pickup day</legend>
        <div className="order-days">
          {drop.pickup_days.map((date) => (
            <button key={date} type="button" aria-pressed={date === day} onClick={() => onDay(date)}>
              <strong>{formatDays([date])}</strong>
              <small>Selected</small>
            </button>
          ))}
        </div>
      </fieldset>
      {drop.sold_out && (
        <div className="order-sold-out" role="status">
          <strong className="display">Sold out this week</strong>
          <p>This week's drop is all gone. The next drop menu goes up on [Mon 6 PM].</p>
          <Link to="/book/1">Feeding 20 or more? Book catering</Link>
        </div>
      )}
      <div className="order-items">
        {drop.items.map((item) => (
          <Item
            key={item.id}
            item={item}
            qty={quantities[item.id] ?? 0}
            onChange={(qty) => onQuantity(item.id, qty)}
          />
        ))}
      </div>
      <Link to="/book/1" className="order-catering mobile-only">
        Feeding 20 or more? <strong>Book catering</strong>
      </Link>
    </>
  )
}

export default MenuStep
