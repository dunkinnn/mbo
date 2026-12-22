import { Link, useSearchParams } from 'react-router'
import { useApi } from '../../lib/api.ts'
import { formatDateTime, formatEventDate, formatLongDay, formatMoney } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import { listFood, weekLabel, type DropOrderDetails, type WeekRow } from './drop.ts'
import PackingList from './PackingList.tsx'
import StatusBadge from './StatusBadge.tsx'
import { useAction } from './use-action.ts'

type Week = WeekRow & { cutoff_at: string; pickup_days: string[] }
type List = { week: Week | null; weeks: WeekRow[]; orders: DropOrderDetails[] }

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

function DropOrders() {
  const [params, setParams] = useSearchParams()
  const request = useApi<List>(`/api/admin/orders?${params}`)
  const { busy, error, send } = useAction(request.reload)
  const { week, weeks = [], orders = [] } = request.data ?? {}
  const days = week?.pickup_days ?? []
  const toMake = orders.filter((order) => order.status === 'paid' || order.status === 'payment_submitted')
  const toCheck = orders.filter((order) => order.status === 'payment_submitted').length
  const paid = orders.filter((order) => order.status === 'paid' || order.status === 'picked_up')
  const paidTotal = paid.reduce((sum, order) => sum + order.total_cents, 0)

  return (
    <AdminLayout request={request}>
      <div className="admin-title">
        <div>
          <h1>Weekly drop orders</h1>
          {week && (
            <p className="muted">
              Pre-orders {week.status === 'live' ? 'close' : 'closed'} {formatDateTime(week.cutoff_at)}
            </p>
          )}
        </div>
        <div className="actions">
          <Link to="/admin/drop/menu" className="btn btn-main">
            Edit weekly menu
          </Link>
          <button type="button" className="btn btn-plain" onClick={() => window.print()}>
            Print packing list
          </button>
        </div>
      </div>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {week && (
        <dl className="stats">
          {days.map((day) => {
            const forDay = toMake.filter((order) => order.pickup_day === day)
            const items = forDay.flatMap((order) => order.lines).reduce((sum, line) => sum + line.qty, 0)
            return (
              <div key={day} className="panel">
                <dt>{formatLongDay(day)}</dt>
                <dd>{plural(items, 'item')}</dd>
                <dd className="muted">{plural(forDay.length, 'order')} to hand over</dd>
              </div>
            )
          })}
          <div className="panel">
            <dt>Paid this week</dt>
            <dd>{formatMoney(paidTotal)}</dd>
            <dd className="muted">{plural(toCheck, 'payment')} to check</dd>
          </div>
        </dl>
      )}

      <section className="panel booking-table">
        <div className="table-bar">
          <h2>
            Orders <span className="muted">({orders.length})</span>
          </h2>
          {weeks.length > 1 && week && (
            <select
              aria-label="Week"
              value={week.id}
              onChange={(e) => setParams({ week: e.target.value })}
            >
              {weeks.map((other) => (
                <option key={other.id} value={other.id}>
                  {weekLabel(other)}
                </option>
              ))}
            </select>
          )}
        </div>
        {orders.length ? (
          <table>
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Pickup</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Receipt no.</th>
                <th>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.ref}>
                  <td data-label="Order">
                    <Link to={`/admin/drop/${order.ref}`}>
                      <strong>{order.ref}</strong>
                    </Link>
                  </td>
                  <td data-label="Customer">{order.name}</td>
                  <td data-label="Pickup">{formatEventDate(order.pickup_day)}</td>
                  <td data-label="Items">{listFood(order.lines)}</td>
                  <td data-label="Total">
                    <strong>{formatMoney(order.total_cents)}</strong>
                  </td>
                  <td data-label="Status">
                    <StatusBadge status={order.status} />
                  </td>
                  <td data-label="Receipt no.">{order.payment?.receipt_no ?? '-'}</td>
                  <td>
                    {order.status === 'paid' ? (
                      <button
                        type="button"
                        className="btn btn-plain btn-icon"
                        disabled={busy}
                        onClick={() =>
                          window.confirm(`Mark ${order.ref} as picked up? This cannot be undone.`) &&
                          send(`/orders/${order.ref}/picked-up`)
                        }
                      >
                        <ActionLabel action="Mark picked up" of={order.ref} />
                      </button>
                    ) : (
                      <Link to={`/admin/drop/${order.ref}`} className="btn btn-plain btn-icon">
                        <ActionLabel
                          action={order.status === 'payment_submitted' ? 'Check payment' : 'View'}
                          of={order.ref}
                        />
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="table-empty muted" role="status">
            {week ? 'No orders for this week yet.' : 'No weekly drop is published yet.'}
          </p>
        )}
      </section>

      <p className="muted workflow">
        How an order moves: <strong>Payment to check</strong> → you confirm it → <strong>Paid</strong> → you hand
        over the food → <strong>Picked up</strong>.
      </p>

      <PackingList days={days} orders={orders} />
    </AdminLayout>
  )
}

export default DropOrders
