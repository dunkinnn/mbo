import type { ReactNode } from 'react'
import { formatDays, formatMoney } from '../../lib/format.ts'
import { countItems, type Order } from '../../lib/order.ts'

function OrderCard({ order, children }: { order: Order; children?: ReactNode }) {
  const { lines } = order

  return (
    <div className="order-card">
      <strong>Your order · pickup {formatDays([order.pickup_day])}</strong>
      {lines.length ? (
        <ul>
          {lines.map((line) => (
            <li key={line.name}>
              <span>
                {line.qty} × {line.name}
              </span>
              <strong>{formatMoney(line.qty * line.price_cents)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>No items yet. Add something from this week's menu.</p>
      )}
      <div className="order-total" aria-live="polite">
        <strong>{countItems(lines)}</strong>
        <span className="display">{formatMoney(order.total_cents)}</span>
      </div>
      {children}
      <small>Pickup in Cranbourne at {order.pickup_window}. Pay by PayID, no fees.</small>
    </div>
  )
}

export default OrderCard
