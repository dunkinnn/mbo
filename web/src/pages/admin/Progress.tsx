import type { BookingStatus } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import { statusText } from './bookings.ts'

const steps = ['Request received', 'Menu confirmed', 'Deposit sent', 'Payment checked', 'Booked']

// The step the owner or customer is on, counted from 0.
const currentStep: Partial<Record<BookingStatus, number>> = {
  requested: 1,
  quoted: 2,
  payment_submitted: 3,
  booked: 5,
  completed: 5,
}

function Progress({ status }: { status: BookingStatus }) {
  const current = currentStep[status]

  return (
    <section className="panel" aria-label="Booking progress">
      {current !== undefined && (
        <ol className="progress">
          {steps.map((step, index) => (
            <li
              key={step}
              className={index < current ? 'done' : undefined}
              aria-current={index === current ? 'step' : undefined}
            >
              <span>
                {index < current ? <Icon name="check" size={14} strokeWidth={3} /> : index + 1}
              </span>
              {step}
              {index < current && <span className="visually-hidden">, done</span>}
            </li>
          ))}
        </ol>
      )}
      <p className="muted">{statusText[status].next}</p>
    </section>
  )
}

export default Progress
