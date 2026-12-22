import { useState } from 'react'
import { useApi, type Menu } from '../../lib/api.ts'
import { formatMoney, toCents } from '../../lib/format.ts'
import type { BookingDetails, PickedDish } from './bookings.ts'
import Card from './Card.tsx'
import DishPicks from './DishPicks.tsx'
import ReasonForm from './ReasonForm.tsx'
import { buttonRow } from './styles.ts'
import { useAction } from './use-action.ts'

type Props = { booking: BookingDetails; onDone: () => void }

const kinds = ['main', 'side'] as const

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
    if (!kinds.every((kind) => dishes.some((dish) => dish.kind === kind && picked.includes(dish.id))))
      return setError('Pick at least 1 main and 1 side.')
    if (!total) return setError('Enter a price per head, like 35 or 35.50.')
    if (!depositCents || depositCents > total)
      return setError('Enter a deposit that is not more than the total.')
    send(
      `${path}/quote`,
      { dishes: picked, price_per_head_cents: priceCents, deposit_cents: depositCents },
      { title: 'Menu and price confirmed', text: 'Next, email the deposit details to the customer.' },
    )
  }

  return (
    <Card
      title="Confirm menu and price"
      note="After you confirm, the email with the deposit details is ready to send."
    >
      <DishPicks dishes={dishes} picked={picked} allowed={allowed} guests={booking.guests} onChange={setPicked} />
      {menu.failed && <p className="text-muted">The other dishes could not load. Refresh to change the menu.</p>}
      <div className="grid items-end gap-3 sm:grid-cols-3">
        <label className="fld">
          Price per head ($)
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="fld">
          Deposit ($)
          <input inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
        </label>
        <p className="grid rounded-xl bg-cream px-4 py-2.5">
          <span className="text-sm text-muted">Total for {booking.guests} guests</span>
          <strong className="text-xl leading-tight tabular-nums">{total ? formatMoney(total) : '-'}</strong>
        </p>
      </div>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <div className={buttonRow}>
        <ReasonForm
          open="Decline request"
          label="Why can't you take it? The customer sees this in the email."
          submit="Decline request"
          busy={busy}
          onSend={(reason) => 
            send(`${path}/decline`, { reason }, { title: 'Request declined', text: 'Email the customer to tell them.' })
          }
        />
        <button type="button" className="btn btn-main" disabled={busy} onClick={confirm}>
          {busy ? 'Saving...' : 'Confirm menu and price'}
        </button>
      </div>
    </Card>
  )
}

export default ConfirmMenu
