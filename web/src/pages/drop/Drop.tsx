import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { cleanPhone, limits } from '../../../../shared/booking.ts'
import AgreeNote from '../../components/checkout/AgreeNote.tsx'
import CheckoutHeader from '../../components/checkout/CheckoutHeader.tsx'
import Field from '../../components/checkout/Field.tsx'
import { postApi, useApi, type Drop as DropWeek } from '../../lib/api.ts'
import {
  clearDropDraft,
  loadDropDraft,
  saveDropDraft,
  type DropDraft,
} from '../../lib/drop-draft.ts'
import { formatDays } from '../../lib/format.ts'
import { type Order } from '../../lib/order.ts'
import DropLayout from './DropLayout.tsx'
import MenuStep from './MenuStep.tsx'
import OrderCard from './OrderCard.tsx'
import '../../components/checkout/checkout.css'

function DropForm({ week, reload }: { week: DropWeek; reload: () => void }) {
  const step = Number(useParams().step)
  const navigate = useNavigate()
  const [draft, setDraft] = useState(loadDropDraft)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // The weekly order limit sells out every item, even with portions left.
  const drop = {
    ...week,
    items: week.items.map((item) => ({ ...item, sold_out: item.sold_out || week.sold_out })),
  }
  const day = drop.pickup_days.includes(draft.day) ? draft.day : drop.pickup_days[0]

  // Never keeps more than what is left, since other people order at the same time.
  const picks = drop.items
    .map((item) => ({
      item,
      qty: item.sold_out ? 0 : Math.min(draft.quantities[item.id] ?? 0, item.left),
    }))
    .filter((pick) => pick.qty > 0)
  const quantities = Object.fromEntries(picks.map(({ item, qty }) => [item.id, qty]))

  const order: Order = {
    pickup_day: day,
    pickup_window: drop.pickup_window,
    total_cents: picks.reduce((sum, { item, qty }) => sum + qty * item.price_cents, 0),
    lines: picks.map(({ item, qty }) => ({ name: item.name, qty, price_cents: item.price_cents })),
  }

  const change = (changes: Partial<DropDraft>) => {
    const next = { ...draft, ...changes }
    setDraft(next)
    saveDropDraft(next)
    setError('')
  }

  if (step !== 1 && (step !== 2 || !picks.length)) return <Navigate to="/drop/1" replace />

  if (step === 1)
    return (
      <DropLayout
        key={step}
        step={step}
        order={order}
        cta={
          drop.sold_out
            ? 'Sold out this week'
            : picks.length
              ? `Pre-order for ${formatDays([day])}`
              : 'Add an item first'
        }
        disabled={!picks.length}
        error={error}
        onNext={() => navigate('/drop/2')}
      >
        {() => (
          <MenuStep
            drop={drop}
            day={day}
            quantities={quantities}
            onDay={(next) => change({ day: next })}
            onQuantity={(id, qty) => change({ quantities: { ...quantities, [id]: qty } })}
          />
        )}
      </DropLayout>
    )

  const { name, phone } = draft

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      const { ref } = await postApi<{ ref: string }>('/api/orders', {
        pickup_day: day,
        lines: picks.map(({ item, qty }) => ({ item_id: item.id, qty })),
        name,
        phone,
      })
      clearDropDraft()
      navigate(`/drop/pay/${ref}`, { state: { phone }, replace: true })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
      reload()
    }
  }

  return (
    <DropLayout
      key={step}
      step={step}
      order={order}
      cta="Continue to pay"
      invalid={!name.trim() || !cleanPhone(phone)}
      error={error}
      busy={busy}
      back="/drop/1"
      onNext={send}
    >
      {(showErrors) => (
        <>
          <p className="book-hint">
            We'll only call you if something changes with your order. Fields marked required must be
            filled in.
          </p>
          <div className="field-grid">
            <Field
              label="Name"
              hint="required"
              autoComplete="name"
              maxLength={limits.name}
              value={name}
              onChange={(e) => change({ name: e.target.value })}
              error={showErrors && !name.trim() && 'enter your name for the pickup.'}
            />
            <Field
              label="Mobile number"
              hint="required"
              type="tel"
              autoComplete="tel"
              placeholder="04xx xxx xxx"
              maxLength={limits.phone}
              value={phone}
              onChange={(e) => change({ phone: e.target.value })}
              error={showErrors && !cleanPhone(phone) && 'enter a mobile number like 04xx xxx xxx.'}
            />
          </div>
          <p className="book-note">
            Pickup in Cranbourne on {formatDays([day])} at {drop.pickup_window}.
          </p>
          <AgreeNote action="placing this order" />
          <div className="mobile-only">
            <OrderCard order={order} />
          </div>
        </>
      )}
    </DropLayout>
  )
}

function Drop() {
  const { data, failed, reload } = useApi<{ drop: DropWeek | null }>('/api/drops/current')
  if (data?.drop) return <DropForm week={data.drop} reload={reload} />

  const text = data
    ? 'Pre-orders are closed right now. Check back soon for the next menu.'
    : failed
      ? 'We could not load the menu. Please try again soon.'
      : "Loading this week's menu..."

  return (
    <div className="book">
      <CheckoutHeader title="Weekly drop" drop />
      <main className="outcome">
        <p role="status">{text}</p>
      </main>
    </div>
  )
}

export default Drop
