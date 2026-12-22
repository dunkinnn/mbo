import { Link } from 'react-router'
import type { BookingStatus, OrderStatus } from '../../../../shared/status.ts'
import { useApi } from '../../lib/api.ts'
import { formatDateTime } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { statusText } from './bookings.ts'
import StatusBadge from './StatusBadge.tsx'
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

  return (
    <AdminLayout request={request}>
      <div className="admin-title">
        <div>
          <h1>Notifications</h1>
          <p className="muted" role="status">
            {unread ? `${unread} unread` : 'You are all caught up.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-plain"
          disabled={busy || !unread}
          onClick={() => send('/notifications/read')}
        >
          Mark all as read
        </button>
      </div>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      {alerts.length ? (
        <ul className="alerts panel">
          {alerts.map((alert) => {
            const link = linkFor(alert)
            const status = alert.booking_status ?? alert.order_status
            return (
              <li key={alert.id} className={alert.is_read ? undefined : 'unread'}>
                <div>
                  <p>
                    {!alert.is_read && <span className="visually-hidden">Unread: </span>}
                    {alert.body}
                  </p>
                  <div className="alert-about">
                    {status && <StatusBadge status={status} />}
                    <small className="muted">{formatDateTime(alert.created_at)}</small>
                  </div>
                </div>
                <Link
                  to={link.to}
                  className={alert.is_read ? 'btn btn-plain' : 'btn btn-main'}
                  onClick={() => !alert.is_read && send('/notifications/read', { id: alert.id })}
                >
                  {link.text}
                  <span className="visually-hidden"> for {alert.body}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="panel">No notifications yet.</p>
      )}
    </AdminLayout>
  )
}

export default Notifications
