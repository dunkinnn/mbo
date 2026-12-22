import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish, type Tier } from '../../lib/api.ts'
import { toCents } from '../../lib/format.ts'
import { tierLabel } from '../../lib/tiers.ts'
import AdminLayout from './AdminLayout.tsx'
import Card from './Card.tsx'
import DishList from './DishList.tsx'
import ItemCard from './ItemCard.tsx'
import PageTitle from './PageTitle.tsx'
import SaveMessage from './SaveMessage.tsx'
import { checkbox, columns } from './styles.ts'
import { useAction } from './use-action.ts'
import { useEditor } from './use-editor.ts'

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
  { kind: 'main', title: 'Mains', one: 'main' },
  { kind: 'side', title: 'Sides', one: 'side' },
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
  const [saved, setSaved] = useState('')
  // The form fills again after saving, so this puts the keyboard back where it was.
  const [focus, setFocus] = useState('')

  const save = async (body: unknown, focusId: string) => {
    setSaved('')
    setFocus(focusId)
    if (await send('/menu', body)) setSaved('Saved. The website is updated.')
  }

  return (
    <AdminLayout request={request}>
      {/* A saved menu comes back changed, and the new key fills the form again. */}
      {request.data && (
        <MenuForm
          key={JSON.stringify(request.data)}
          menu={request.data}
          busy={busy}
          error={error}
          saved={saved}
          focus={focus}
          onSave={save}
          onProblem={(text) => {
            setSaved('')
            setError(text)
          }}
        />
      )}
      {/* Stays on the page while the form fills again, so screen readers hear the message. */}
      <p className="visually-hidden" aria-live="polite">
        {error || saved}
      </p>
    </AdminLayout>
  )
}

type FormProps = {
  menu: SavedMenu
  busy: boolean
  error: string
  saved: string
  focus: string
  onSave: (body: unknown, focusId: string) => void
  onProblem: (text: string) => void
}

function MenuForm({ menu, busy, error, saved, focus, onSave, onProblem }: FormProps) {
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

  const bodyWith = (list: DishForm[]) => ({
    deposit_percent: toWhole(deposit),
    lead_time_days: toWhole(lead),
    tiers: tiers.map((row) => ({
      id: row.tier.id,
      price_per_head_cents: toCents(row.price),
      mains_allowed: toWhole(row.mains),
      sides_allowed: toWhole(row.sides),
    })),
    dishes: list.map((dish) => ({
      id: dish.id,
      kind: dish.kind,
      item_name: dish.name.trim(),
      item_description: dish.description.trim(),
      photo_url: dish.photo_url,
      active: dish.active,
    })),
  })
  const body = bodyWith(dishes)
  const [before] = useState(() => JSON.stringify(body))
  const dirty = JSON.stringify(body) !== before
  const editor = useEditor(dirty, () => onProblem(''), focus)

  const problem = (text: string, field: string, key?: string) => {
    onProblem(text)
    editor.goTo(field, { key, wrong: true })
  }

  const submit = (focusId: string, list = dishes) => {
    for (const { tier, price, mains, sides } of tiers) {
      const group = `${tierLabel(tier)} guests`
      if (!toCents(price)) return problem(`Enter a price for ${group}, like 35.`, `price-${tier.id}`)
      if (!toWhole(mains)) return problem(`Enter how many mains ${group} can pick, at least 1.`, `mains-${tier.id}`)
      if (!toWhole(sides)) return problem(`Enter how many sides ${group} can pick, at least 1.`, `sides-${tier.id}`)
    }
    if (Number.isNaN(toWhole(deposit))) return problem('Enter the deposit as a whole number, like 30.', 'deposit')
    if (Number.isNaN(toWhole(lead))) return problem('Enter the days ahead as a whole number, like 7.', 'lead-time')
    const unnamed = list.find((dish) => !dish.name.trim())
    if (unnamed) return problem('Give every dish a name.', `${unnamed.key}-name`, unnamed.key)
    onSave(bodyWith(list), focusId)
  }

  const addDish = (kind: Dish['kind']) => {
    const dish = newDish(kind)
    setDishes([...dishes, dish])
    editor.goTo(`${dish.key}-name`, { key: dish.key })
  }

  // A new dish gets another key once it is saved, so its list title takes the focus.
  const saveDish = ({ id, key, kind }: DishForm) => ({
    label: 'Save changes',
    busy,
    error,
    run: () => (dirty ? submit(id ? `${key}-edit` : `${kind}-title`) : editor.close()),
  })
  // A saved dish leaves the website straight away, and a new one was never there.
  const removeDish = ({ id, key, kind, name }: DishForm) => {
    const list = dishes.filter((other) => other.key !== key)
    if (id) {
      if (!busy && window.confirm(`Remove ${name || 'this dish'} from the menu?`)) submit(`${kind}-title`, list)
      return
    }
    setDishes(list)
    editor.goTo(`${kind}-title`)
  }

  return (
    <>
      <PageTitle
        title="Menu and prices"
        note="Saved changes show on the website straight away. Old bookings keep their price."
      >
        <a href="/" target="_blank" className="btn btn-plain">
          Preview site<span className="visually-hidden"> (opens a new tab)</span>
        </a>
      </PageTitle>

      <div className={columns}>
        <Card title="Price per person" note="What each guest group pays, and how many dishes that price includes.">
          <table className="price-table" aria-label="Price per person">
            <thead>
              <tr>
                <th scope="col">Guests</th>
                <th scope="col">Price ($)</th>
                <th scope="col">Mains included</th>
                <th scope="col">Sides included</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map(({ tier, price, mains, sides }, index) => (
                <tr key={tier.id}>
                  <th scope="row">{tierLabel(tier)}</th>
                  <td>
                    <input
                      {...editor.field(`price-${tier.id}`)}
                      aria-label={`Price per person in dollars, ${tierLabel(tier)} guests`}
                      inputMode="decimal"
                      value={price}
                      onChange={(e) => changeTier(index, { price: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      {...editor.field(`mains-${tier.id}`)}
                      aria-label={`Mains included, ${tierLabel(tier)} guests`}
                      inputMode="numeric"
                      value={mains}
                      onChange={(e) => changeTier(index, { mains: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      {...editor.field(`sides-${tier.id}`)}
                      aria-label={`Sides included, ${tierLabel(tier)} guests`}
                      inputMode="numeric"
                      value={sides}
                      onChange={(e) => changeTier(index, { sides: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Booking rules" note="These apply to new requests.">
          <label className="fld">
            Deposit (% of the total)
            <input
              {...editor.field('deposit')}
              inputMode="numeric"
              placeholder="Not set yet"
              value={deposit}
              onChange={(e) => setDeposit(e.target.value)}
            />
          </label>
          <label className="fld">
            Customers must book at least (days ahead)
            <input
              {...editor.field('lead-time')}
              inputMode="numeric"
              placeholder="Not set yet"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
            />
          </label>
          <SaveMessage error={error} saved={saved} dirty={dirty} />
          <button
            type="button"
            id="save-button"
            className="btn btn-main"
            aria-disabled={busy}
            onClick={() => !busy && submit('save-button')}
          >
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </Card>
      </div>

      <div className="grid items-start gap-5 min-[81.25rem]:grid-cols-2">
        {kinds.map(({ kind, title, one }) => {
          const list = dishes.filter((dish) => dish.kind === kind)
          return (
            <DishList
              key={kind}
              id={`${kind}-title`}
              title={title}
              count={list.length}
              empty={`No ${title.toLowerCase()} yet. Press Add ${one} to start.`}
              action={
                <button type="button" className="btn btn-plain gap-1 px-4" onClick={() => addDish(kind)}>
                  <Icon name="plus" size={16} />
                  Add {one}
                </button>
              }
            >
              {list.map((dish) => (
                <ItemCard
                  key={dish.key}
                  item={dish}
                  editor={editor}
                  status={dish.active ? 'On website' : 'Hidden'}
                  good={dish.active}
                  save={saveDish(dish)}
                  onChange={(update) => changeDish(dish.key, update)}
                  onRemove={() => removeDish(dish)}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <label className="flex min-h-11 items-center gap-2.5 font-medium">
                      <input
                        type="checkbox"
                        className={checkbox}
                        checked={dish.active}
                        onChange={(e) => changeDish(dish.key, { active: e.target.checked })}
                      />
                      Show on the website
                    </label>
                    {!dish.used && (
                      <button type="button" className="btn btn-danger" onClick={() => removeDish(dish)}>
                        Remove<span className="visually-hidden"> {dish.name || 'new dish'}</span>
                      </button>
                    )}
                  </div>
                </ItemCard>
              ))}
            </DishList>
          )
        })}
      </div>

    </>
  )
}

export default MenuPrices
