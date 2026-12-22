import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import Icon from '../../components/Icon.tsx'
import BookingHeader from './BookingHeader.tsx'

const stepNames = ['Guests', 'Menu', 'Event', 'Details', 'Review', 'Pay deposit']

type Props = {
  step: number
  heading: string
  barLabel: string
  barAmount: string
  cta: string
  // Marks the form as not ready, so the fields show their errors instead of moving on.
  invalid: boolean
  error?: string
  busy?: boolean
  onNext: () => void
  summary: ReactNode
  children: (showErrors: boolean) => ReactNode
}

function BookingLayout(props: Props) {
  const { step, heading, invalid, error, busy, onNext } = props
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)
  const [tries, setTries] = useState(0)
  const paying = step === stepNames.length

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    if (tries) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tries])

  const submit = () => {
    if (invalid) setTries(tries + 1)
    else if (!busy) onNext()
  }

  return (
    <div className="book">
      <BookingHeader
        title={paying ? 'Pay your deposit' : 'Book catering'}
        note={`Step ${step} of ${stepNames.length} · ${stepNames[step - 1]}`}
      />
      <main className="book-layout">
        <section className="book-main" aria-labelledby="step-title">
          <span className="book-step">
            Step {step} of {stepNames.length}
          </span>
          <h1 id="step-title" className="display">
            {heading}
          </h1>
          <ol className="book-steps" aria-label="Booking steps">
            {stepNames.map((name, index) => (
              <li key={name} className={index < step ? 'on' : undefined}>
                <button
                  type="button"
                  disabled={paying || index + 1 >= step}
                  aria-current={index + 1 === step ? 'step' : undefined}
                  onClick={() => navigate(`/book/${index + 1}`)}
                >
                  {index + 1}. {name}
                </button>
              </li>
            ))}
          </ol>
          <form
            ref={formRef}
            className="book-card"
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            {props.children(tries > 0)}
            {error && (
              <p className="field-error" role="alert">
                Error: {error}
              </p>
            )}
            <div className="book-actions">
              {step > 1 && !paying && (
                <button
                  type="button"
                  className="button button-outline book-back"
                  onClick={() => navigate(`/book/${step - 1}`)}
                >
                  <Icon name="back" size={18} strokeWidth={2.5} />
                  <span>Back</span>
                </button>
              )}
              <div className="book-amount" aria-live="polite">
                <small>{props.barLabel}</small>
                <strong>{props.barAmount}</strong>
              </div>
              <button type="submit" className="button button-blue" disabled={busy}>
                {busy ? 'Sending...' : props.cta}
                <Icon name="arrow" size={18} strokeWidth={2.5} />
              </button>
            </div>
          </form>
        </section>
        {props.summary}
      </main>
    </div>
  )
}

export default BookingLayout
