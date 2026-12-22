import { Link, useSearchParams } from 'react-router'
import { useApi } from '../../lib/api.ts'
import { formatDateTime, formatEventDate, formatMoney } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import { listFood, weekLabel, type DropOrderDetails, type WeekRow } from './drop.ts'
import PackingList from './PackingList.tsx'
import PageTitle from './PageTitle.tsx'
import Person from './Person.tsx'
import Stats from './Stats.tsx'
import StatusBadge from './StatusBadge.tsx'
import Steps from './Steps.tsx'
import { cell, iconButton } from './styles.ts'
import { Empty, Table, TableCard, TableRow } from './Table.tsx'
import Trend from './Trend.tsx'
import { useAction } from './use-action.ts'

type Week = WeekRow & { cutoff_at: string; pickup_days: string[] }
type List = {
  week: Week | null
  weeks: WeekRow[]
  orders: DropOrderDetails[]
  // The week before this one.
  before: { orders: number; paid_cents: number }
}

const countItems = (orders: DropOrderDetails[]) =>
  orders.flatMap((order) => order.lines).reduce((sum, line) => sum + line.qty, 0)

function DropOrders() {
  const [params, setParams] = useSearchParams()
  const request = useApi<List>(`/api/admin/orders?${params}`)
  const { busy, error, send } = useAction(request.reload)
  const { week, weeks = [], orders = [], before = { orders: 0, paid_cents: 0 } } = request.data ?? {}
  const days = week?.pickup_days ?? []
  const toMake = orders.filter((order) => order.status === 'paid' || order.status === 'payment_submitted')
  const toCheck = orders.filter((order) => order.status === 'payment_submitted').length
  const paid = orders.filter((order) => order.status === 'paid' || order.status === 'picked_up')
  const active = [...paid, ...orders.filter((order) => order.status === 'payment_submitted')]
  const paidTotal = paid.reduce((sum, order) => sum + order.total_cents, 0)

  return (
    <AdminLayout request={request}>
      <PageTitle
        title="Weekly drop orders"
        note={week && `Pre-orders ${week.status === 'live' ? 'close' : 'closed'} ${formatDateTime(week.cutoff_at)}`}
      >
        <button type="button" className="btn btn-plain" onClick={() => window.print()}>
          Print packing list
        </button>
        <Link to="/admin/drop/menu" className="btn btn-main">
          Edit weekly menu
        </Link>
      </PageTitle>

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      {week && (
        <Stats
          label="This week"
          stats={[
            {
              label: 'Orders this week',
              value: active.length,
              note: <Trend now={active.length} before={before.orders} since="last week" />,
            },
            {
              label: 'Paid this week',
              value: formatMoney(paidTotal),
              note: <Trend now={paidTotal} before={before.paid_cents} since="last week" money />,
            },
            {
              label: 'Items to make',
              value: countItems(toMake),
              note: days
                .map((day) => `${formatEventDate(day)}: ${countItems(toMake.filter((order) => order.pickup_day === day))}`)
                .join(' · '),
            },
            {
              label: 'Payments to check',
              value: toCheck,
              note: toCheck ? 'Find them in your bank app' : 'Nothing waiting',
            },
          ]}
        />
      )}

      <TableCard
        label="Orders"
        bar={
          <>
            <h2>
              Orders <span className="font-normal text-muted">({orders.length})</span>
            </h2>
            {weeks.length > 1 && week && (
              <label className="fld">
                <span className="visually-hidden">Week</span>
                <select value={week.id} onChange={(e) => setParams({ week: e.target.value })}>
                  {weeks.map((other) => (
                    <option key={other.id} value={other.id}>
                      {weekLabel(other)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        }
      >
        {orders.length ? (
          <Table headings={['Customer', 'Pickup', 'Items', 'Total', 'Status', 'Actions']}>
            {orders.map((order) => (
              <TableRow key={order.ref}>
                <td className={cell}>
                  <Person name={order.name} note={order.ref} />
                </td>
                <td className={`${cell} col-span-2 font-medium`}>
                  <span className="desk:hidden">Pickup </span>
                  {formatEventDate(order.pickup_day)}
                </td>
                <td className={`${cell} col-span-2 wrap-anywhere`}>{listFood(order.lines)}</td>
                <td className={`${cell} col-start-2 row-start-1 text-right desk:text-left`}>
                  <strong className="text-base tabular-nums">{formatMoney(order.total_cents)}</strong>
                </td>
                <td className={`${cell} col-span-2`}>
                  <StatusBadge status={order.status} />
                  {order.payment && (
                    <span className="mt-1 block text-sm text-muted">Receipt {order.payment.receipt_no}</span>
                  )}
                </td>
                <td className={`${cell} col-span-2 desk:text-right`}>
                  {order.status === 'paid' ? (
                    <button
                      type="button"
                      className={`${iconButton} w-full`}
                      disabled={busy}
                      onClick={() =>
                        window.confirm(`Mark ${order.ref} as picked up? This cannot be undone.`) &&
                        send(`/orders/${order.ref}/picked-up`)
                      }
                    >
                      <ActionLabel action="Mark picked up" of={order.ref} />
                    </button>
                  ) : (
                    <Link to={`/admin/drop/${order.ref}`} className={`${iconButton} w-full`}>
                      <ActionLabel
                        action={order.status === 'payment_submitted' ? 'Check payment' : 'View'}
                        of={order.ref}
                      />
                    </Link>
                  )}
                </td>
              </TableRow>
            ))}
          </Table>
        ) : (
          <Empty
            icon="star"
            title={week ? 'No orders yet' : 'No weekly drop yet'}
            text={week ? 'Pre-orders for this week show here.' : 'Publish a weekly menu, and the orders show here.'}
          />
        )}
      </TableCard>

      <Steps
        title="How an order moves"
        steps={[
          ['payment_submitted', 'You find the payment in your bank and confirm it.'],
          ['paid', 'You hand over the food on pickup day.'],
          ['picked_up', 'The order is done.'],
        ]}
      />

      <PackingList days={days} orders={orders} />
    </AdminLayout>
  )
}

export default DropOrders
