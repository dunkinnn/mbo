import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { limits, MAX_GUESTS, methods, occasions } from '../../../../shared/booking.ts'
import { melbourneDate } from '../../../../shared/melbourne.ts'
import { useApi, type Dish, type Tier } from '../../lib/api.ts'
import { emptyDraft, type Draft } from '../../lib/booking-draft.ts'
import { formatMoney } from '../../lib/format.ts'
import { tierFor } from '../../lib/tiers.ts'
import { methodText } from '../book/labels.ts'
import AdminLayout from './AdminLayout.tsx'
import Card from './Card.tsx'
import DishPicks from './DishPicks.tsx'
import PageTitle from './PageTitle.tsx'
import { columns, stack } from './styles.ts'
import { useAction } from './use-action.ts'

type OwnerMenu = { tiers: Tier[]; dishes: (Dish & { active: 0 | 1 })[] }

function NewBooking() {
  const request = useApi<OwnerMenu>('/api/admin/menu')

  return (
    <AdminLayout request={request}>
      <PageTitle title="New booking" note="Add a booking you took by phone, message or in person." />
      {request.data && <BookingForm menu={request.data} />}
    </AdminLayout>
  )
}

function BookingForm({ menu }: { menu: OwnerMenu }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState(emptyDraft)
  const [guests, setGuests] = useState(String(emptyDraft.guests))
  const [today] = useState(() => melbourneDate(Date.now()))
  const [picked, setPicked] = useState<number[]>([])
  const { busy, error, send, setError } = useAction()

  const dishes = menu.dishes.filter((dish) => dish.active)
  const count = Number(guests)
  const tier = tierFor(menu.tiers, count)

  const field = (name: keyof Draft) => ({
    value: String(draft[name]),
    onChange: (e: { target: { value: string } }) => setDraft({ ...draft, [name]: e.target.value }),
  })
  const idsOf = (kind: Dish['kind']) =>
    dishes.filter((dish) => dish.kind === kind && picked.includes(dish.id)).map((dish) => dish.id)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const [mains, sides] = [idsOf('main'), idsOf('side')]
    if (!mains.length || !sides.length) return setError('Pick at least 1 main and 1 side.')
    const saved = await send<{ ref: string }>(
      '/bookings',
      { ...draft, guests: count, mains, sides },
      { title: 'Booking added' },
    )
    if (saved) navigate(`/admin/bookings/${saved.ref}`, { replace: true })
  }

  return (
    <form className={columns} onSubmit={submit}>
      <div className={stack}>
        <Card title="Customer">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="fld">
              Name
              <input required maxLength={limits.name} autoComplete="off" {...field('name')} />
            </label>
            <label className="fld">
              Mobile number
              <input type="tel" required maxLength={limits.phone} autoComplete="off" {...field('phone')} />
            </label>
            <label className="fld">
              Email
              <input type="email" required maxLength={limits.email} autoComplete="off" {...field('email')} />
            </label>
            <label className="fld">
              Instagram (optional)
              <input maxLength={limits.instagram} autoCapitalize="none" autoComplete="off" {...field('instagram')} />
            </label>
          </div>
        </Card>
        <Card title="Event">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="fld">
              Guests
              <input
                type="number"
                required
                min={menu.tiers[0].min_guests}
                max={MAX_GUESTS}
                value={guests}
                onChange={(e) => setGuests(e.target.value)}
              />
            </label>
            <label className="fld">
              Occasion
              <select {...field('occasion')}>
                {occasions.map((occasion) => (
                  <option key={occasion}>{occasion}</option>
                ))}
              </select>
            </label>
            <label className="fld">
              Event date
              <input type="date" required min={today} {...field('event_date')} />
            </label>
            <label className="fld">
              Serving time
              <input type="time" required {...field('serve_time')} />
            </label>
            <label className="fld">
              Pickup or delivery
              <select {...field('method')}>
                {methods.map((method) => (
                  <option key={method} value={method}>
                    {methodText[method].label}
                  </option>
                ))}
              </select>
            </label>
            {draft.method === 'delivery' && (
              <label className="fld">
                Delivery address
                <input required maxLength={limits.address} autoComplete="off" {...field('address')} />
              </label>
            )}
          </div>
        </Card>
        <Card title="Menu">
          <DishPicks
            dishes={dishes}
            picked={picked}
            allowed={{ main: tier.mains_allowed, side: tier.sides_allowed }}
            guests={count}
            onChange={setPicked}
          />
          <label className="fld">
            Dietary needs or notes (optional)
            <textarea rows={3} maxLength={limits.dietary_notes} {...field('dietary_notes')} />
          </label>
        </Card>
      </div>

      <Card title="Total" className="desk:sticky desk:top-7">
        <p role="status">
          <strong className="block text-3xl leading-none font-bold tracking-tight tabular-nums">
            {formatMoney(count * tier.price_per_head_cents)}
          </strong>
          <span className="mt-2 block text-muted">
            {count} guests × {formatMoney(tier.price_per_head_cents)} each
          </span>
        </p>
        <p className="text-sm text-muted">You can change the price and set the deposit on the next page.</p>
        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-main" disabled={busy}>
          {busy ? 'Saving...' : 'Save booking'}
        </button>
      </Card>
    </form>
  )
}

export default NewBooking
