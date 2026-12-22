import { useState, type ReactNode } from 'react'
import { limits } from '../../../../shared/booking.ts'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish, type Tier } from '../../lib/api.ts'
import { toCents } from '../../lib/format.ts'
import { tierLabel } from '../../lib/tiers.ts'
import AdminLayout from './AdminLayout.tsx'
import PhotoPicker from './PhotoPicker.tsx'
import { useAction } from './use-action.ts'

type SavedMenu = {
  deposit_percent: number | null
  lead_time_days: number | null
  tiers: Tier[]
  dishes: (Dish & { active: 0 | 1; used: 0 | 1 })[]
}

type DishForm = {
  // Tells new dishes apart before they are saved.
  key: string
  id: number | null
  kind: Dish['kind']
  name: string
  description: string
  photo_url: string | null
  active: boolean
  used: boolean
}

const kinds = [
  { kind: 'main', title: 'Mains', add: 'Add main' },
  { kind: 'side', title: 'Sides', add: 'Add side' },
] as const

const newDish = (kind: Dish['kind']): DishForm => ({
  key: crypto.randomUUID(),
  id: null,
  kind,
  name: '',
  description: '',
  photo_url: null,
  active: true,
  used: false,
})

const toText = (value: number | null) => (value === null ? '' : String(value))
// Returns null for an empty field, and NaN for text that is not a whole number.
const toWhole = (text: string) => {
  if (!text.trim()) return null
  return /^\d+$/.test(text.trim()) ? Number(text) : NaN
}

function MenuPrices() {
  const request = useApi<SavedMenu>('/api/admin/menu')
  const { busy, error, send, setError } = useAction(request.reload)
  const [saved, setSaved] = useState(false)

  const save = async (body: unknown) => {
    setSaved(false)
    setSaved(Boolean(await send('/menu', body)))
  }

  return (
    <AdminLayout request={request}>
      {/* A saved menu comes back changed, and the new key fills the form again. */}
      {request.data && (
        <MenuForm
          key={JSON.stringify(request.data)}
          menu={request.data}
          busy={busy}
          message={error ? <p className="admin-error">{error}</p> : saved && <p className="admin-saved">Saved. The website is updated.</p>}
          onSave={save}
          onProblem={(text) => {
            setSaved(false)
            setError(text)
          }}
        />
      )}
      {/* Stays on the page while the form fills again, so screen readers hear the message. */}
      <p className="visually-hidden" aria-live="polite">
        {error || (saved && 'Saved. The website is updated.')}
      </p>
    </AdminLayout>
  )
}

type FormProps = {
  menu: SavedMenu
  busy: boolean
  message: ReactNode
  onSave: (body: unknown) => void
  onProblem: (text: string) => void
}

function MenuForm({ menu, busy, message, onSave, onProblem }: FormProps) {
  const [deposit, setDeposit] = useState(toText(menu.deposit_percent))
  const [lead, setLead] = useState(toText(menu.lead_time_days))
  const [tiers, setTiers] = useState(() =>
    menu.tiers.map((tier) => ({
      tier,
      price: String(tier.price_per_head_cents / 100),
      mains: String(tier.mains_allowed),
      sides: String(tier.sides_allowed),
    })),
  )
  const [dishes, setDishes] = useState<DishForm[]>(() =>
    menu.dishes.map((dish) => ({
      ...dish,
      key: String(dish.id),
      description: dish.description ?? '',
      active: Boolean(dish.active),
      used: Boolean(dish.used),
    })),
  )

  const changeTier = (index: number, update: { price?: string; mains?: string; sides?: string }) =>
    setTiers((old) => old.map((row, i) => (i === index ? { ...row, ...update } : row)))
  const changeDish = (key: string, update: Partial<DishForm>) =>
    setDishes((old) => old.map((dish) => (dish.key === key ? { ...dish, ...update } : dish)))

  const submit = () => {
    if (Number.isNaN(toWhole(deposit))) return onProblem('Enter the deposit as a whole number, like 30.')
    if (Number.isNaN(toWhole(lead))) return onProblem('Enter the days ahead as a whole number, like 7.')
    if (tiers.some((row) => !toCents(row.price))) return onProblem('Enter a price for every guest group.')
    if (tiers.some((row) => !toWhole(row.mains) || !toWhole(row.sides)))
      return onProblem('Let every guest group pick at least 1 main and 1 side.')
    if (dishes.some((dish) => !dish.name.trim())) return onProblem('Give every dish a name.')
    onSave({
      deposit_percent: toWhole(deposit),
      lead_time_days: toWhole(lead),
      tiers: tiers.map((row) => ({
        id: row.tier.id,
        price_per_head_cents: toCents(row.price),
        mains_allowed: toWhole(row.mains),
        sides_allowed: toWhole(row.sides),
      })),
      dishes: dishes.map((dish) => ({
        id: dish.id,
        kind: dish.kind,
        item_name: dish.name,
        item_description: dish.description,
        photo_url: dish.photo_url,
        active: dish.active,
      })),
    })
  }

  return (
    <>
      <div className="admin-title">
        <div>
          <h1>Menu and prices</h1>
          <p className="muted">Saved changes show on the website straight away. Old bookings keep their price.</p>
        </div>
        <a href="/" target="_blank" className="btn btn-plain">
          Preview site<span className="visually-hidden"> (opens a new tab)</span>
        </a>
      </div>

      <section className="panel">
        <h2>Catering price per head</h2>
        <div className="tier-list">
          {tiers.map((row, index) => (
            <fieldset key={row.tier.id}>
              <legend>{tierLabel(row.tier)} guests</legend>
              <label className="fld">
                Price ($)
                <input
                  inputMode="decimal"
                  value={row.price}
                  onChange={(e) => changeTier(index, { price: e.target.value })}
                />
              </label>
              <label className="fld">
                Mains
                <input
                  inputMode="numeric"
                  value={row.mains}
                  onChange={(e) => changeTier(index, { mains: e.target.value })}
                />
              </label>
              <label className="fld">
                Sides
                <input
                  inputMode="numeric"
                  value={row.sides}
                  onChange={(e) => changeTier(index, { sides: e.target.value })}
                />
              </label>
            </fieldset>
          ))}
        </div>
        <div className="item-numbers">
          <label className="fld">
            Deposit (% of the total)
            <input inputMode="numeric" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
          </label>
          <label className="fld">
            Book at least (days ahead)
            <input inputMode="numeric" value={lead} onChange={(e) => setLead(e.target.value)} />
          </label>
        </div>
      </section>

      {kinds.map(({ kind, title }) => (
        <section key={kind} className="dish-list" aria-labelledby={`${kind}-title`}>
          <h2 id={`${kind}-title`}>{title}</h2>
          {dishes
            .filter((dish) => dish.kind === kind)
            .map((dish) => (
              <fieldset key={dish.key} className="panel item-editor">
                <legend className="visually-hidden">{dish.name || 'New dish'}</legend>
                <PhotoPicker
                  photo={dish.photo_url}
                  name={dish.name}
                  onChange={(photo_url) => changeDish(dish.key, { photo_url })}
                />
                <div className="item-fields">
                  <label className="fld">
                    Name
                    <input
                      value={dish.name}
                      // A dish the owner just added is ready to type in.
                      autoFocus={dish.id === null}
                      maxLength={limits.item_name}
                      onChange={(e) => changeDish(dish.key, { name: e.target.value })}
                    />
                  </label>
                  <label className="fld">
                    Description
                    <textarea
                      rows={2}
                      value={dish.description}
                      maxLength={limits.item_description}
                      onChange={(e) => changeDish(dish.key, { description: e.target.value })}
                    />
                  </label>
                  <div className="contact-buttons">
                    <label className="tick">
                      <input
                        type="checkbox"
                        checked={dish.active}
                        onChange={(e) => changeDish(dish.key, { active: e.target.checked })}
                      />
                      Show on the website
                    </label>
                    {!dish.used && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => setDishes((old) => old.filter((other) => other.key !== dish.key))}
                      >
                        Remove<span className="visually-hidden"> {dish.name || 'new dish'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </fieldset>
            ))}
        </section>
      ))}

      <div className="save-bar">
        <div aria-hidden="true">{message}</div>
        {kinds.map(({ kind, add }) => (
          <button
            key={kind}
            type="button"
            className="btn btn-plain"
            onClick={() => setDishes((old) => [...old, newDish(kind)])}
          >
            <Icon name="plus" size={16} />
            {add}
          </button>
        ))}
        <button type="button" className="btn btn-main" disabled={busy} onClick={submit}>
          {busy ? 'Saving...' : 'Save changes'}
        </button>
      </div>
    </>
  )
}

export default MenuPrices
