import { useState } from 'react'
import { useNavigate } from 'react-router'
import { cleanPhone, limits } from '../../../../shared/booking.ts'
import CheckoutHeader from '../../components/checkout/CheckoutHeader.tsx'
import Field from '../../components/checkout/Field.tsx'
import StepTitle from '../../components/checkout/StepTitle.tsx'
import { postApi } from '../../lib/api.ts'
import { useStepForm } from '../../lib/use-step-form.ts'
import '../../components/checkout/checkout.css'

// Turns 1042, mbo1042 or MBO-1042 into MBO-1042.
const cleanRef = (text: string) => {
  const number = /^(?:mbo)?[\s-]*(\d{1,9})$/i.exec(text.trim())?.[1]
  return number ? `MBO-${number}` : null
}

function Status() {
  const navigate = useNavigate()
  const [number, setNumber] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const reference = cleanRef(number)

  // Bookings and orders share one set of numbers, so this tries both.
  const find = async () => {
    setBusy(true)
    setError('')
    const lookUp = (kind: 'bookings' | 'orders') => postApi(`/api/${kind}/${reference}/lookup`, { phone })
    try {
      const page = await lookUp('bookings').then(
        () => 'book',
        () => lookUp('orders').then(() => 'drop'),
      )
      navigate(`/${page}/pay/${reference}`, { state: { phone } })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  const { formRef, showErrors, onSubmit } = useStepForm(!reference || !cleanPhone(phone), busy, find)

  return (
    <div className="book">
      <CheckoutHeader title="Check my booking" />
      <main className="outcome">
        <StepTitle text="Check my booking" />
        <p>See where your catering booking or weekly drop order is up to.</p>
        <form ref={formRef} noValidate onSubmit={onSubmit}>
          <Field
            label="Booking or order number"
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="MBO-1042"
            maxLength={20}
            value={number}
            onChange={(e) => {
              setNumber(e.target.value)
              setError('')
            }}
            error={showErrors && !reference && 'enter your number, like MBO-1042.'}
          />
          <Field
            label="Mobile number"
            type="tel"
            autoComplete="tel"
            placeholder="04xx xxx xxx"
            maxLength={limits.phone}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value)
              setError('')
            }}
            error={showErrors && !cleanPhone(phone) && 'enter the mobile number you booked with.'}
          />
          {error && (
            <p className="field-error" role="alert">
              Error: {error}
            </p>
          )}
          <button type="submit" className="button button-blue" disabled={busy}>
            {busy ? 'Checking...' : 'Check status'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default Status
