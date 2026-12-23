import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { limits } from '../../../../shared/booking.ts'
import { addDays } from '../../../../shared/melbourne.ts'
import Icon from '../../components/Icon.tsx'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatLongDay, toCents } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { isWhole, weekLabel, type WeekRow } from './drop.ts'
import Card from './Card.tsx'
import DishList from './DishList.tsx'
import DishPicker, { type Pick } from './DishPicker.tsx'
import DropItemEditor, { type ItemForm } from './DropItemEditor.tsx'
import { useModal, type Success } from './modal.ts'
import PageTitle from './PageTitle.tsx'
import SaveMessage from './SaveMessage.tsx'
import { card, cardGroup, checkbox, choice } from './styles.ts'
import { Empty } from './Table.tsx'
import { useAction } from './use-action.ts'
import { useEditor } from './use-editor.ts'

type SavedItem = {
  id: number
  name: string
  description: string | null
  price_cents: number
  stock: number
  held: number
  active: 0 | 1
  ordered: 0 | 1
  photo_url: string | null
}

type ListedWeek = WeekRow & { cutoff_at: string }

type Week = WeekRow & {
  cutoff: string
  pickup_days: string[]
  pickup_window: string
  max_orders: number | null
  orders_held: number
  items: SavedItem[]
}

function DropMenu() {
  const [params, setParams] = useSearchParams()
  const list = useApi<{ weeks: ListedWeek[] }>('/api/admin/drop-weeks')
  const weeks = list.data?.weeks ?? []
  const start = useAction(list.reload)
  const wanted = Number(params.get('week'))
  const week =
    weeks.find((other) => other.id === wanted) ?? weeks.find((other) => other.status === 'live') ?? weeks[0]
  const choices = weeks.filter((other) => other.status !== 'closed' || other.id === week?.id)
  const [now] = useState(() => Date.now())
  const hasEnded = (other: ListedWeek) => new Date(other.cutoff_at).getTime() <= now
  // The next menu starts once the newest week stops taking orders.
  const canStart = !weeks.length || (weeks[0].status !== 'draft' && hasEnded(weeks[0]))

  const startNext = async () => {
    const made = await start.send<{ id: number }>('/drop-weeks', {}, {
      title: 'New menu started',
      text: 'It is a draft, so customers cannot see it yet.',
    })
    if (made) setParams({ week: String(made.id) })
  }

  return (
    <AdminLayout request={list}>
      <PageTitle title="Weekly drop menu" note="Set the food, photos, prices and how many you can make.">
        {choices.length > 1 && week ? (
          <label className="fld">
            <span className="visually-hidden">Week</span>
            <select value={week.id} onChange={(e) => setParams({ week: e.target.value })}>
              {choices.map((other) => (
                <option key={other.id} value={other.id}>
                  {weekLabel(other)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          week && (
            <p className="flex flex-wrap items-center gap-2.5 font-semibold">
              Week of {formatLongDay(week.week_start)}
              <WeekBadge status={week.status} ended={hasEnded(week)} />
            </p>
          )
        )}
        {canStart && (
          <button type="button" className="btn btn-plain" disabled={start.busy} onClick={startNext}>
            {weeks.length ? "Start next week's menu" : 'Start the first menu'}
          </button>
        )}
      </PageTitle>
      {start.error && (
        <p className="admin-error" role="alert">
          {start.error}
        </p>
      )}
      {week ? (
        <WeekEditor key={week.id} id={week.id} onPublished={list.reload} />
      ) : (
        <div className={card}>
          <Empty icon="star" title="No weekly menu yet" text="Start one with the button above, then add the food." />
        </div>
      )}
    </AdminLayout>
  )
}

function WeekBadge({ status, ended }: { status: WeekRow['status']; ended: boolean }) {
  if (status === 'draft') return <span className="badge">Draft</span>
  if (status === 'closed' || ended) return <span className="badge">Pre-orders closed</span>
  return <span className="badge badge-status badge-booked">Live</span>
}

function WeekEditor({ id, onPublished }: { id: number; onPublished: () => void }) {
  const { data, failed, reload } = useApi<Week>(`/api/admin/drop-weeks/${id}`)
  const { busy, error, send, setError } = useAction()

  const save = async (body: unknown, publish: boolean, success?: Success) => {
    const saved =
      data?.status === 'draft'
        ? { title: 'Draft saved', text: 'Customers cannot see it yet.' }
        : { title: 'Changes saved', text: 'The website is updated.' }
    const message = success ?? { ...saved, focus: 'save-button' }
    if (!(await send(`/drop-weeks/${id}`, body, publish ? undefined : message))) return
    const published = { title: 'Menu published', text: 'Customers can order now.', focus: 'save-button' }
    if (publish && (await send(`/drop-weeks/${id}/publish`, {}, published))) onPublished()
    reload()
  }

  if (failed)
    return (
      <div className={`${card} grid justify-items-start gap-4 p-5`} role="alert">
        <p>This week could not load.</p>
        <button type="button" className="btn btn-plain" onClick={reload}>
          Try again
        </button>
      </div>
    )
  if (!data) return <p role="status">Loading...</p>
  return (
    <>
      {/* A saved week comes back changed, and the new key fills the form again. */}
      <WeekForm
        key={JSON.stringify(data)}
        week={data}
        busy={busy}
        error={error}
        onSave={save}
        onProblem={setError}
      />
      <p className="visually-hidden" aria-live="polite">
        {error}
      </p>
    </>
  )
}

type FormProps = {
  week: Week
  busy: boolean
  error: string
  onSave: (body: unknown, publish: boolean, success?: Success) => void
  onProblem: (text: string) => void
}

function WeekForm({ week, busy, error, onSave, onProblem }: FormProps) {
  const [limit, setLimit] = useState(week.max_orders === null ? '' : String(week.max_orders))
  const [days, setDays] = useState(week.pickup_days)
  const [pickupWindow, setPickupWindow] = useState(week.pickup_window)
  const [cutoff, setCutoff] = useState(week.cutoff)
  const [items, setItems] = useState<ItemForm[]>(() =>
    week.items.map((item) => ({
      key: String(item.id),
      id: item.id,
      name: item.name,
      description: item.description ?? '',
      price: String(item.price_cents / 100),
      stock: String(item.stock),
      held: item.held,
      ordered: Boolean(item.ordered),
      active: Boolean(item.active),
      photo_url: item.photo_url,
    })),
  )
  const { ask } = useModal()
  const [adding, setAdding] = useState(false)

  const change = (key: string, update: Partial<ItemForm>) =>
    setItems((old) => old.map((item) => (item.key === key ? { ...item, ...update } : item)))

  const bodyWith = (list: ItemForm[]) => ({
    max_orders: limit.trim() ? Number(limit) : null,
    pickup_days: days,
    pickup_window: pickupWindow.trim(),
    cutoff,
    items: list.map((item) => ({
      id: item.id,
      item_name: item.name.trim(),
      item_description: item.description.trim(),
      price_cents: toCents(item.price),
      stock: Number(item.stock),
      active: item.active,
      photo_url: item.photo_url,
    })),
  })
  const body = bodyWith(items)
  const [before] = useState(() => JSON.stringify(body))
  const dirty = JSON.stringify(body) !== before
  const editor = useEditor(dirty, () => onProblem(''))

  const problem = (text: string, field: string, key?: string) => {
    onProblem(text)
    editor.goTo(field, { key, wrong: true })
  }

  const submit = (publish: boolean, list = items, success?: Success) => {
    if (limit.trim() && !isWhole(limit)) return problem('Enter a whole number for the order limit.', 'order-limit')
    for (const { key, name, price, stock } of list) {
      if (!name.trim()) return problem('Give every item a name.', `${key}-name`, key)
      if (!toCents(price)) return problem(`Enter a price for ${name.trim()}, like 15.`, `${key}-price`, key)
      if (!isWhole(stock)) return problem(`Enter the portions for ${name.trim()}, like 20.`, `${key}-stock`, key)
    }
    onSave(bodyWith(list), publish, success)
  }

  const publish = async () => {
    const sure = await ask({
      title: 'Publish this menu?',
      text: 'Customers will see it right away. The week that is live now closes for new orders.',
      yes: 'Yes, publish it',
      icon: 'star',
    })
    if (sure) submit(true)
  }

  const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

  // Each week keeps its own copy, so later changes to the list never touch ordered food.
  const addPicks = (picks: Pick[]) => {
    const list = [
      ...items,
      ...picks.map(({ dish, price, stock }) => ({
        key: crypto.randomUUID(),
        id: null,
        name: dish.name,
        description: [dish.drop_unit, dish.description].filter(Boolean).join('. ').slice(0, limits.item_description),
        photo_url: dish.photo_url,
        price,
        stock,
        held: 0,
        ordered: false,
        active: true,
      })),
    ]
    setItems(list)
    setAdding(false)
    submit(false, list)
  }

  // Ordered food stays for its orders, so it is hidden instead.
  const remove = async ({ key, name, ordered }: ItemForm) => {
    const sure = await ask({
      title: ordered ? `Hide ${name}?` : `Delete ${name}?`,
      text: ordered
        ? 'Customers already ordered it, so it can only be hidden from the site.'
        : "It comes off this week's menu only. Your menu list does not change.",
      yes: ordered ? 'Hide' : 'Delete',
      danger: true,
    })
    if (busy || !sure) return
    const list = ordered
      ? items.map((item) => (item.key === key ? { ...item, active: false } : item))
      : items.filter((item) => item.key !== key)
    setItems(list)
    submit(false, list, {
      title: ordered ? 'Item hidden' : 'Item deleted',
      text: `${name} is ${ordered ? 'hidden from the site' : 'off the weekly menu'}.`,
      focus: 'items-title',
    })
  }

  const saveLabel = week.status === 'live' ? 'Save to site' : 'Save draft'
  const saveItem = { label: saveLabel, busy, error, run: () => (dirty ? submit(false) : editor.close()) }

  if (week.status === 'closed') return <p className={`${card} p-5`}>This week is closed, so it cannot change.</p>

  return (
    <div className={cardGroup}>
      <Card
        title="Orders and pickup"
        side={<p className="text-muted">{week.orders_held} {week.orders_held === 1 ? 'order' : 'orders'} so far</p>}
      >
        <div className="grid items-end gap-4 desk:grid-cols-3">
          <label className="fld">
            Order limit (empty means no limit)
            <input {...editor.field('order-limit')} inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value)} />
          </label>
          <label className="fld">
            Pre-orders close (Melbourne time)
            <input type="datetime-local" value={cutoff} onChange={(e) => setCutoff(e.target.value)} />
          </label>
          <label className="fld">
            Pickup window
            <input
              value={pickupWindow}
              maxLength={limits.pickup_window}
              onChange={(e) => setPickupWindow(e.target.value)}
            />
          </label>
        </div>
        <fieldset className="flex flex-wrap gap-2">
          <legend className="mb-2">Pickup days</legend>
          {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
            const day = addDays(week.week_start, offset)
            return (
              <label key={day} className={choice}>
                <input
                  type="checkbox"
                  className={checkbox}
                  checked={days.includes(day)}
                  onChange={(e) => setDays(e.target.checked ? [...days, day] : days.filter((d) => d !== day))}
                />
                {formatEventDate(day)}
              </label>
            )
          })}
        </fieldset>
      </Card>

      <DishList
        id="items-title"
        title="Menu items"
        count={items.length}
        empty="No items yet. Press Add item to pick from the menu list."
        action={
          <button type="button" className="btn btn-plain gap-1 px-4" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} />
            Add item
          </button>
        }
      >
        {items.map((item) => (
          <DropItemEditor
            key={item.key}
            item={item}
            editor={editor}
            save={saveItem}
            onChange={(update) => change(item.key, update)}
            onDelete={() => remove(item)}
          />
        ))}
      </DishList>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <SaveMessage error={error} dirty={dirty} className="flex-[1_1_200px]" />
        <button
          type="button"
          id="save-button"
          className={`btn px-4 ${week.status === 'live' ? 'btn-main' : 'btn-plain'}`}
          aria-disabled={busy}
          onClick={() => !busy && submit(false)}
        >
          {busy ? 'Saving...' : saveLabel}
        </button>
        {week.status === 'draft' && (
          <button
            type="button"
            className="btn btn-main px-4"
            disabled={busy}
            onClick={publish}
          >
            Publish to site
          </button>
        )}
      </div>
      {adding && (
        <DishPicker
          title="Add to this week"
          priced
          busy={busy}
          error=""
          isAdded={(dish) => items.some((item) => sameName(item.name, dish.name))}
          onAdd={addPicks}
          onClose={() => setAdding(false)}
        />
      )}
    </div>
  )
}

export default DropMenu
