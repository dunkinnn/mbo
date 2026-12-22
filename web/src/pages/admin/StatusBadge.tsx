import type { BookingStatus, OrderStatus } from '../../../../shared/status.ts'
import { statusText } from './bookings.ts'
import { orderText } from './drop.ts'

const labels = { ...orderText, ...statusText }

function StatusBadge({ status }: { status: BookingStatus | OrderStatus }) {
  return <span className={`badge badge-status badge-${status}`}>{labels[status].label}</span>
}

export default StatusBadge
