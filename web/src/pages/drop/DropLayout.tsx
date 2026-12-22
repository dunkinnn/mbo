import type { ReactNode } from 'react'
import { Link } from 'react-router'
import Icon from '../../components/Icon.tsx'
import CheckoutHeader from '../../components/checkout/CheckoutHeader.tsx'
import StepTitle from '../../components/checkout/StepTitle.tsx'
import { formatDays, formatMoney } from '../../lib/format.ts'
import { countItems, type Order } from '../../lib/order.ts'
import { useStepForm } from '../../lib/use-step-form.ts'
import OrderCard from './OrderCard.tsx'
import '../../components/checkout/checkout.css'
import './drop.css'

const steps = [
  { name: 'Pick your food', heading: "This week's drop" },
  { name: 'Your details', heading: 'Your details' },
  { name: 'Pay', heading: 'Pay now' },
]

type Props = {
  step: number
  order: Order
  cta: string
  // Greys the button out, such as when nothing is picked yet.
  disabled?: boolean
  // Marks the form as not ready, so the fields show their errors instead of moving on.
  invalid?: boolean
  error: string
  busy?: boolean
  back?: string
  onNext: () => void
  children: (showErrors: boolean) => ReactNode
}

function DropLayout(props: Props) {
  const { step, order, error, busy, disabled, invalid = false, back, onNext } = props
  const { formRef, showErrors, onSubmit } = useStepForm(invalid, busy, onNext)
  const { name, heading } = steps[step - 1]

  const submit = (
    <button type="submit" className="button button-blue" disabled={busy || disabled}>
      {busy ? 'Sending...' : props.cta}
    </button>
  )

  return (
    <div className="book order">
      <CheckoutHeader title="Weekly drop" note={`Step ${step} of ${steps.length} · ${name}`} drop />
      <main>
        <form ref={formRef} className="book-layout" noValidate onSubmit={onSubmit}>
          <section className="book-main" aria-labelledby="step-title">
            <span className="book-step">
              Step {step} of {steps.length}
            </span>
            <StepTitle text={heading} />
            {error && (
              <p className="field-error order-error" role="alert">
                Error: {error}
              </p>
            )}
            <div className={step === 1 ? 'order-menu' : 'book-card'}>
              {props.children(showErrors)}
            </div>
            <div className="book-actions">
              {back && (
                <Link to={back} className="button button-outline book-back">
                  <Icon name="back" size={18} strokeWidth={2.5} />
                  <span>Back</span>
                </Link>
              )}
              <div className="book-amount" aria-live="polite">
                <small>
                  {formatDays([order.pickup_day])} · {countItems(order.lines)}
                </small>
                <strong>{formatMoney(order.total_cents)}</strong>
              </div>
              {submit}
            </div>
          </section>
          <aside className="book-aside" aria-label="Order summary">
            <OrderCard order={order}>{submit}</OrderCard>
            <Link to="/book/1" className="order-catering">
              Feeding 20 or more? <strong>Book catering</strong>
            </Link>
          </aside>
        </form>
      </main>
    </div>
  )
}

export default DropLayout
