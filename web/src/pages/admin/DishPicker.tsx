import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish } from '../../lib/api.ts'
import { toCents } from '../../lib/format.ts'
import DishDialog from './DishDialog.tsx'
import { priceText, type ListDish } from './dishes.ts'
import { isWhole } from './drop.ts'
import ItemDialog from './ItemDialog.tsx'
import ItemPhoto from './ItemPhoto.tsx'
import { checkbox } from './styles.ts'

export type Pick = { dish: ListDish; price: string; stock: string }

type Props = {
  title: string
  // Shows one kind of dish, or every dish when it is empty.
  kind?: Dish['kind']
  // Asks for the price and portions of each picked dish.
  priced?: boolean
  busy: boolean
  error: string
  isAdded: (dish: ListDish) => boolean
  onAdd: (picks: Pick[]) => void
  onClose: () => void
}

// Ticks dishes from the menu list, so nobody types them again.
function DishPicker({ title, kind, priced, busy, error, isAdded, onAdd, onClose }: Props) {
  const { data, failed, reload } = useApi<{ dishes: ListDish[] }>('/api/admin/dishes')
  const [ticked, setTicked] = useState<Record<number, { price?: string; stock: string }>>({})
  const [creating, setCreating] = useState(false)
  const [problem, setProblem] = useState('')

  const dishes = data?.dishes.filter((dish) => (!kind || dish.kind === kind) && !isAdded(dish)) ?? []
  const picks = dishes.flatMap((dish) => {
    const tick = ticked[dish.id]
    return tick ? { dish, price: tick.price ?? priceText(dish.drop_price_cents), stock: tick.stock } : []
  })

  const change = (id: number, update: { price?: string; stock?: string }) =>
    setTicked((old) => ({ ...old, [id]: { ...old[id], ...update } }))
  const toggle = (id: number) =>
    setTicked(({ [id]: tick, ...rest }) => (tick ? rest : { ...rest, [id]: { stock: '' } }))

  const stop = (text: string, field?: string) => {
    setProblem(text)
    if (field) document.getElementById(field)?.focus()
  }

  const add = () => {
    if (!picks.length) return stop('Tick at least one dish.')
    if (priced)
      for (const { dish, price, stock } of picks) {
        if (!toCents(price)) return stop(`Enter a price for ${dish.name}, like 15.`, `pick-${dish.id}-price`)
        if (!isWhole(stock)) return stop(`Enter the portions for ${dish.name}, like 20.`, `pick-${dish.id}-stock`)
      }
    setProblem('')
    onAdd(picks)
  }

  return (
    <>
      <ItemDialog
        title={title}
        save={{ label: picks.length ? `Add ${picks.length}` : 'Add', busy, error: problem || error, run: add }}
        onCancel={onClose}
      >
        <div className="grid gap-3 sm:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted">Tick the dishes you want to add.</p>
            <button type="button" className="btn btn-plain gap-1 px-4" onClick={() => setCreating(true)}>
              <Icon name="plus" size={16} />
              New dish
            </button>
          </div>
          {failed && <p className="admin-error">The menu list could not load. Close this and try again.</p>}
          {!data && !failed && <p role="status">Loading...</p>}
          {data && !dishes.length && (
            <p className="px-4 py-10 text-center text-muted">
              Nothing left to add. Press New dish to put another one in the list.
            </p>
          )}
          {dishes.length > 0 && (
            <ul className="grid gap-2">
              {dishes.map((dish) => {
                const pick = picks.find((other) => other.dish.id === dish.id)
                return (
                  <li key={dish.id} className="rounded-xl border border-line has-checked:border-blue has-checked:bg-blue-soft">
                    <label className="flex cursor-pointer items-center gap-3.5 px-3.5 py-2.5">
                      <input
                        type="checkbox"
                        className={checkbox}
                        checked={Boolean(pick)}
                        onChange={() => toggle(dish.id)}
                      />
                      <ItemPhoto photo={dish.photo_url} />
                      <span className="grid min-w-0">
                        <strong className="font-semibold wrap-anywhere">{dish.name}</strong>
                        <span className="truncate text-sm text-body">{dish.description}</span>
                      </span>
                    </label>
                    {priced && pick && (
                      <div className="grid grid-cols-2 gap-3 px-3.5 pb-3.5">
                        <label className="fld">
                          Price ($)
                          <input
                            id={`pick-${dish.id}-price`}
                            inputMode="decimal"
                            value={pick.price}
                            onChange={(e) => change(dish.id, { price: e.target.value })}
                          />
                        </label>
                        <label className="fld">
                          Portions
                          <input
                            id={`pick-${dish.id}-stock`}
                            inputMode="numeric"
                            value={pick.stock}
                            onChange={(e) => change(dish.id, { stock: e.target.value })}
                          />
                        </label>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </ItemDialog>
      {creating && (
        <DishDialog
          kind={kind ?? 'main'}
          kindFixed={Boolean(kind)}
          onClose={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false)
            setTicked((old) => ({ ...old, [id]: { stock: '' } }))
            reload()
          }}
        />
      )}
    </>
  )
}

export default DishPicker
