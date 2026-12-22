import type { BookingStatus } from '../../../../shared/status.ts'
import { statusText } from './bookings.ts'

function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`badge badge-${status}`}>{statusText[status].label}</span>
}

export default StatusBadge
