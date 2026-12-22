import { Navigate, useLocation } from 'react-router'
import Outcome from '../../components/checkout/Outcome.tsx'

export type SentBooking = { ref: string; name: string; event: string; total: string }

function RequestSent() {
  const sent = useLocation().state as SentBooking | null
  if (!sent) return <Navigate to="/book/1" replace />

  return (
    <Outcome
      title="Request sent"
      rows={[
        ['Booking', sent.ref],
        ['Event', sent.event],
        ['Estimated total', sent.total],
      ]}
      status="Waiting for MBO to confirm"
    >
      Thanks {sent.name}! MBO will check your menu and email you within [24 hours] with a link to pay
      your deposit. Nothing is charged yet.
    </Outcome>
  )
}

export default RequestSent
