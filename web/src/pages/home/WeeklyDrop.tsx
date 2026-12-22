import { Link } from 'react-router'
import { isLow, photoSrc, stockText, useApi, type Drop } from '../../lib/api.ts'
import { formatCutoff, formatDays, formatMoney } from '../../lib/format.ts'

const introText = (drop: Drop | null | undefined, failed: boolean) => {
  if (failed) return 'We could not load the menu.'
  if (drop === undefined) return "Loading this week's menu..."
  if (drop === null) return 'Pre-orders are closed right now. Check back soon for the next menu.'
  if (drop.sold_out) return "This week's menu is all gone. Check back soon for the next one."
  return `Pre-order this week's menu for pickup ${formatDays(drop.pickup_days)}. Pre-orders close ${formatCutoff(drop.cutoff_at)}.`
}

function WeeklyDrop() {
  const { data, failed, reload } = useApi<{ drop: Drop | null }>('/api/drops/current')
  const drop = data?.drop

  return (
    <section id="drop" className="drop" aria-labelledby="drop-title">
      <div className="container drop-layout">
        <div className="drop-intro">
          <span className="tag tag-blue">
            {drop?.sold_out ? 'Sold out this week' : 'Limited weekly drop'}
          </span>
          <h2 id="drop-title" className="display">
            Just feeding yourself?
          </h2>
          <p>{introText(drop, failed)}</p>
          {failed && (
            <button type="button" className="button button-white" onClick={reload}>
              Try again
            </button>
          )}
        </div>
        {drop && (
          <>
            <div className="drop-items">
              {drop.items.slice(0, 2).map((item) => (
                <article key={item.id}>
                  {item.photo_url ? (
                    <img src={photoSrc(item.photo_url)} alt="" />
                  ) : (
                    <div className="photo-slot">{item.name} photo</div>
                  )}
                  <div className="drop-item-text">
                    <h3>{item.name}</h3>
                    <p>{item.description}</p>
                    <div className="drop-item-price">
                      <strong>{formatMoney(item.price_cents)}</strong>
                      <span className={isLow(item) ? 'stock low' : 'stock'}>
                        {stockText(item)}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <Link to="/drop/1" className="button button-white drop-link">
              See this week's menu
            </Link>
          </>
        )}
      </div>
    </section>
  )
}

export default WeeklyDrop
