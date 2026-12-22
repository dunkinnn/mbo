import { formatLongDay } from '../../lib/format.ts'
import { listFood, type DropOrderDetails } from './drop.ts'

type Props = { days: string[]; orders: DropOrderDetails[] }

// Shows only on paper, with paid orders grouped by pickup day.
function PackingList({ days, orders }: Props) {
  return (
    <section className="packing-list">
      <h1>Packing list</h1>
      {days.map((day) => {
        const paid = orders.filter((order) => order.pickup_day === day && order.status === 'paid')
        return (
          <div key={day}>
            <h2>
              {formatLongDay(day)}, {paid.length} paid
            </h2>
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Mobile</th>
                  <th>Items</th>
                  <th>Packed</th>
                </tr>
              </thead>
              <tbody>
                {paid.map((order) => (
                  <tr key={order.ref}>
                    <td>{order.ref}</td>
                    <td>{order.name}</td>
                    <td>{order.phone}</td>
                    <td>{listFood(order.lines)}</td>
                    <td>☐</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
    </section>
  )
}

export default PackingList
