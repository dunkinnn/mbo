import type { BookingStatus } from '../../../../shared/status.ts'
import Icon from '../../components/Icon.tsx'
import { statusText } from './bookings.ts'
import { card } from './styles.ts'

const steps = ['Request received', 'Menu confirmed', 'Deposit sent', 'Payment checked', 'Booked']

// The step the owner or customer is on, counted from 0.
const currentStep: Partial<Record<BookingStatus, number>> = {
  requested: 1,
  quoted: 2,
  payment_submitted: 3,
  booked: 5,
  completed: 5,
}

const circle = (index: number, current: number) => {
  if (index < current) return 'bg-blue text-white'
  return index === current ? 'bg-surface text-blue ring-2 ring-blue ring-inset' : 'bg-soft text-muted'
}

function Progress({ status }: { status: BookingStatus }) {
  const current = currentStep[status]

  return (
    <section className={`${card} overflow-hidden`} aria-label="Booking progress">
      {current !== undefined && (
        <ol className="flex items-center gap-2 px-5 pt-5 pb-4">
          {steps.map((step, index) => (
            <li
              key={step}
              className="flex flex-auto items-center gap-2 last:flex-none"
              aria-current={index === current ? 'step' : undefined}
            >
              <span
                className={`grid size-7 flex-none place-items-center rounded-full text-[13px] font-bold ${circle(index, current)}`}
              >
                {index < current ? <Icon name="check" size={14} strokeWidth={3} /> : index + 1}
              </span>
              {/* Phones name only the current step, in the line below. */}
              <span
                className={`text-sm max-desk:sr-only ${index === current ? 'font-semibold' : index < current ? 'font-medium' : 'text-muted'}`}
              >
                {step}
                {index < current && <span className="visually-hidden">, done</span>}
              </span>
              {index < steps.length - 1 && (
                <span className={`h-0.5 min-w-2 flex-1 rounded-full ${index < current ? 'bg-blue' : 'bg-line'}`} />
              )}
            </li>
          ))}
        </ol>
      )}
      <p className={`bg-blue-soft px-5 py-3 ${current === undefined ? '' : 'border-t border-line'}`}>
        {statusText[status].next}
      </p>
    </section>
  )
}

export default Progress
