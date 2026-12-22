import { useState } from 'react'
import { useApi, type Menu } from '../../lib/api.ts'
import { formatMoney } from '../../lib/format.ts'
import type { BookingDetails, PickedDish } from './bookings.ts'
import ReasonForm from './ReasonForm.tsx'
import { useAction } from './use-action.ts'

type Props = { booking: BookingDetails; onDone: () => void }

const groups = [
  { kind: 'main', title: 'Mains' },
  { kind: 'side', title: 'Sides' },
] as const

// Returns cents, or null when the text is not an amount like 35 or 35.50.
const toCents = (text: string) =>
  /^\d+(\.\d{1,2})?$/.test(text.trim()) ? Math.round(Number(text) * 100) : null

function ConfirmMenu({ booking, onDone }: Props) {
  const menu = useApi<Menu>('/api/menu')
  const [picked, setPicked] = useState(booking.dishes.map((dish) => dish.id))
  const [price, setPrice] = useState(String(booking.price_per_head_cents / 100))
  const [deposit, setDeposit] = useState(
    booking.deposit_cents ? String(booking.deposit_cents / 100) : '',
  )
  const { busy, error, send, setError } = useAction(onDone)

  // Keeps the customer's picks in the list even when a dish has left the menu.
  const dishes: PickedDish[] = [
    ...booking.dishes,
    ...(menu.data?.dishes ?? []).filter((dish) => !booking.dishes.some((other) => other.id === dish.id)),
  ]
  const allowed = { main: booking.mains_allowed, side: booking.sides_allowed }
  const priceCents = toCents(price)
  const total = priceCents && priceCents * booking.guests
  const path = `/bookings/${booking.ref}`

  const confirm = () => {
    const depositCents = toCents(deposit)
    if (!groups.every(({ kind }) => dishes.some((dish) => dish.kind === kind && picked.includes(dish.id))))
      return setError('Pick at least 1 main and 1 side.')
    if (!total) return setError('Enter a price per head, like 35 or 35.50.')
    if (!depositCents || depositCents > total)
      return setError('Enter a deposit that is not more than the total.')
    send(`${path}/quote`, { dishes: picked, price_per_head_cents: priceCents, deposit_cents: depositCents })
  }

  return (
    <section className="panel" aria-labelledby="menu-title">
      <h2 id="menu-title">Confirm menu and price</h2>
      {groups.map(({ kind, title }) => (
        <fieldset key={kind} className="dish-picks">
          <legend>
            {title}{' '}
            <span className="muted">
              ({allowed[kind]} included for {booking.guests} guests)
            </span>
          </legend>
          {dishes
            .filter((dish) => dish.kind === kind)
            .map((dish) => (
              <label key={dish.id} className="tick">
                <input
                  type="checkbox"
                  checked={picked.includes(dish.id)}
                  onChange={(e) =>
                    setPicked(e.target.checked ? [...picked, dish.id] : picked.filter((id) => id !== dish.id))
                  }
                />
                {dish.name}
              </label>
            ))}
        </fieldset>
      ))}
      {menu.failed && <p className="muted">The other dishes could not load. Refresh to change the menu.</p>}
      <div className="price-fields">
        <label className="fld">
          Price per head ($)
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="fld">
          Deposit ($)
          <input inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
        </label>
        <p>
          <span className="muted">Total for {booking.guests} guests</span>
          <strong>{total ? formatMoney(total) : '-'}</strong>
        </p>
      </div>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <ReasonForm
          open="Decline request"
          label="Why can't you take it? The customer sees this in the email."
          submit="Decline request"
          busy={busy}
          onSend={(reason) => send(`${path}/decline`, { reason })}
        />
        <button type="button" className="btn btn-main" disabled={busy} onClick={confirm}>
          {busy ? 'Saving...' : 'Confirm menu and price'}
        </button>
      </div>
      <p className="muted">After you confirm, the email with the deposit details is ready to send.</p>
    </section>
  )
}

export default ConfirmMenu
