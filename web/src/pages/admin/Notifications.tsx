import { Link } from 'react-router'
import type { BookingStatus, OrderStatus } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import { useApi } from '../../lib/api.ts'
import { formatDateTime } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText } from './bookings.ts'
import PageTitle from './PageTitle.tsx'
import StatusBadge from './StatusBadge.tsx'
import { card } from './styles.ts'
import { Empty } from './Table.tsx'
import { useAction } from './use-action.ts'

type Alert = {
  id: number
  body: string
  created_at: string
  is_read: 0 | 1
  drop_week_id: number | null
  booking_ref: string | null
  booking_status: BookingStatus | null
  order_ref: string | null
  order_status: OrderStatus | null
}

const linkFor = (alert: Alert) => {
  if (alert.booking_ref && alert.booking_status)
    return { to: `/admin/bookings/${alert.booking_ref}`, text: statusText[alert.booking_status].action }
  if (alert.order_ref)
    return {
      to: `/admin/drop/${alert.order_ref}`,
      text: alert.order_status === 'payment_submitted' ? 'Check payment' : 'View',
    }
  return { to: `/admin/drop?week=${alert.drop_week_id}`, text: 'See orders' }
}

function Notifications() {
  const request = useApi<{ notifications: Alert[] }>('/api/admin/notifications')
  const { busy, error, send } = useAction(request.reload)
  const alerts = request.data?.notifications ?? []
  const unread = alerts.filter((alert) => !alert.is_read).length

  const groups = [
    { title: 'New', list: alerts.filter((alert) => !alert.is_read) },
    { title: 'Earlier', list: alerts.filter((alert) => alert.is_read) },
  ]

  return (
    <AdminLayout request={request}>
      <PageTitle
        title="Notifications"
        note={<span role="status">{unread ? `${unread} unread` : 'You are all caught up.'}</span>}
      >
        <button
          type="button"
          className="btn btn-plain"
          disabled={busy || !unread}
          onClick={() => send('/notifications/read')}
        >
          Mark all as read
        </button>
      </PageTitle>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      {groups.map(
        ({ title, list }) =>
          list.length > 0 && (
            <section key={title} aria-label={title} className="grid gap-2.5">
              <h2>{title}</h2>
              <ul className={`${card} overflow-hidden`}>
                {list.map((alert) => {
                  const link = linkFor(alert)
                  const status = alert.booking_status ?? alert.order_status
                  return (
                    <li
                      key={alert.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-line px-5 py-4 first:border-t-0"
                    >
                      <span
                        className={`grid size-10 flex-none place-items-center rounded-full ${alert.is_read ? 'bg-soft text-muted' : 'bg-blue-soft text-blue'}`}
                      >
                        <Icon name={alert.booking_ref ? 'calendar' : 'star'} size={18} />
                      </span>
                      <div className="grid min-w-0 flex-1 basis-48 gap-1">
                        <p className={alert.is_read ? undefined : 'font-semibold'}>
                          {!alert.is_read && <span className="visually-hidden">Unread: </span>}
                          {alert.body}
                        </p>
                        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
                          {status && <StatusBadge status={status} />}
                          {formatDateTime(alert.created_at)}
                        </p>
                      </div>
                      <Link
                        to={link.to}
                        className={`btn max-sm:w-full ${alert.is_read ? 'btn-plain' : 'btn-main'}`}
                        onClick={() => !alert.is_read && send('/notifications/read', { id: alert.id })}
                      >
                        {link.text}
                        <span className="visually-hidden"> for {alert.body}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </section>
          ),
      )}
      {!alerts.length && (
        <div className={card}>
          <Empty icon="bell" title="No notifications yet" text="New requests, payments and pre-orders show here." />
        </div>
      )}
    </AdminLayout>
  )
}

export default Notifications
