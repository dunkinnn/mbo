import { useEffect, useEffectEvent, useState } from 'react'
import { useLocation } from 'react-router'
import { cleanPhone, limits } from '../../../../shared/booking.ts'
import { postApi } from '../../lib/api.ts'
import CheckoutHeader from './CheckoutHeader.tsx'
import Field from './Field.tsx'
import StepTitle from './StepTitle.tsx'
import './checkout.css'

type Props<T> = {
  path: string
  title: string
  text: string
  header: string
  drop?: boolean
  onFound: (found: T, phone: string) => void
}

function FindByPhone<T>({ path, title, text, header, drop, onFound }: Props<T>) {
  // The page before may pass the number along, so nobody types it twice.
  const passed: string = useLocation().state?.phone ?? ''
  const [phone, setPhone] = useState('')
  const [searching, setSearching] = useState(Boolean(passed))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const found = useEffectEvent((data: T) => onFound(data, passed))
  useEffect(() => {
    if (passed) postApi<T>(`${path}/lookup`, { phone: passed }).then(found, () => setSearching(false))
  }, [passed, path])

  const find = async () => {
    if (!cleanPhone(phone)) return setError('enter a mobile number like 04xx xxx xxx.')
    setBusy(true)
    try {
      onFound(await postApi<T>(`${path}/lookup`, { phone }), phone)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  if (searching)
    return (
      <div className="book">
        <CheckoutHeader title={header} drop={drop} />
        <main className="outcome">
          <p role="status">Loading...</p>
        </main>
      </div>
    )

  return (
    <div className="book">
      <CheckoutHeader title={header} drop={drop} />
      <main className="outcome">
        <StepTitle text={title} />
        <p>{text}</p>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            find()
          }}
        >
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
            error={error}
          />
          <button type="submit" className="button button-blue" disabled={busy}>
            {busy ? 'Checking...' : 'Continue'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default FindByPhone
