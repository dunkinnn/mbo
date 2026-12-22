import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { limits } from '../../../../shared/booking.ts'
import { addDays } from '../../../../shared/melbourne.ts'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, toCents } from '../../lib/format.ts'
import AdminLayout from './AdminLayout.tsx'
import { weekLabel, type WeekRow } from './drop.ts'
import DropItemEditor, { type ItemForm } from './DropItemEditor.tsx'
import SaveBar from './SaveBar.tsx'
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

type Week = WeekRow & {
  cutoff: string
  pickup_days: string[]
  pickup_window: string
  max_orders: number | null
  orders_held: number
  items: SavedItem[]
}

const newItem = (): ItemForm => ({
  key: crypto.randomUUID(),
  id: null,
  name: '',
  description: '',
  price: '',
  stock: '',
  held: 0,
  ordered: false,
  active: true,
  photo_url: null,
})

const isWhole = (text: string) => /^\d+$/.test(text.trim())

function DropMenu() {
  const [params, setParams] = useSearchParams()
  const list = useApi<{ weeks: WeekRow[] }>('/api/admin/drop-weeks')
  const weeks = list.data?.weeks ?? []
  const start = useAction(list.reload)
  const wanted = Number(params.get('week'))
  const week =
    weeks.find((other) => other.id === wanted) ?? weeks.find((other) => other.status === 'live') ?? weeks[0]

  const startNext = async () => {
    const made = await start.send<{ id: number }>('/drop-weeks')
    if (made) setParams({ week: String(made.id) })
  }

  return (
    <AdminLayout request={list}>
      <div className="admin-title">
        <div>
          <h1>Weekly drop menu</h1>
          <p className="muted">Set the food, photos, prices and how many you can make.</p>
        </div>
        {!weeks.some((other) => other.status === 'draft') && (
          <button type="button" className="btn btn-plain" disabled={start.busy} onClick={startNext}>
            {weeks.length ? "Copy to next week's menu" : 'Start the first menu'}
          </button>
        )}
      </div>
      {start.error && (
        <p className="admin-error" role="alert">
          {start.error}
        </p>
      )}
      <nav className="tabs" aria-label="Choose a week">
        {weeks
          .filter((other) => other.status !== 'closed' || other.id === week?.id)
          .map((other) => (
            <Link
              key={other.id}
              to={`/admin/drop/menu?week=${other.id}`}
              aria-current={other.id === week?.id ? 'page' : undefined}
            >
              {weekLabel(other)}
            </Link>
          ))}
      </nav>
      {week ? (
        <WeekEditor key={week.id} id={week.id} onPublished={list.reload} />
      ) : (
        <p className="panel">No weekly menu yet.</p>
      )}
    </AdminLayout>
  )
}

function WeekEditor({ id, onPublished }: { id: number; onPublished: () => void }) {
  const { data, failed, reload } = useApi<Week>(`/api/admin/drop-weeks/${id}`)
  const { busy, error, send, setError } = useAction()
  const [message, setMessage] = useState('')

  const save = async (body: unknown, publish: boolean) => {
    setMessage('')
    if (!(await send(`/drop-weeks/${id}`, body))) return
    if (publish && (await send(`/drop-weeks/${id}/publish`))) {
      setMessage('Published. Customers can order now.')
      onPublished()
    } else if (!publish) setMessage('Saved.')
    reload()
  }

  if (failed)
    return (
      <div className="panel admin-failed" role="alert">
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
        saved={message}
        onSave={save}
        onProblem={setError}
      />
      {/* Stays on the page while the form fills again, so screen readers hear the message. */}
      <p className="visually-hidden" aria-live="polite">
        {error || message}
      </p>
    </>
  )
}

type FormProps = {
  week: Week
  busy: boolean
  error: string
  saved: string
  onSave: (body: unknown, publish: boolean) => void
  onProblem: (text: string) => void
}

function WeekForm({ week, busy, error, saved, onSave, onProblem }: FormProps) {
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
  const [publishing, setPublishing] = useState(false)

  const change = (key: string, update: Partial<ItemForm>) =>
    setItems((old) => old.map((item) => (item.key === key ? { ...item, ...update } : item)))

  const body = {
    max_orders: limit.trim() ? Number(limit) : null,
    pickup_days: days,
    pickup_window: pickupWindow.trim(),
    cutoff,
    items: items.map((item) => ({
      id: item.id,
      item_name: item.name.trim(),
      item_description: item.description.trim(),
      price_cents: toCents(item.price),
      stock: Number(item.stock),
      active: item.active,
      photo_url: item.photo_url,
    })),
  }
  const [before] = useState(() => JSON.stringify(body))
  const dirty = JSON.stringify(body) !== before
  const editor = useEditor(dirty, () => onProblem(''))

  const problem = (text: string, field: string, key?: string) => {
    onProblem(text)
    editor.goTo(field, { key, wrong: true })
  }

  const submit = (publish: boolean) => {
    setPublishing(false)
    if (limit.trim() && !isWhole(limit)) return problem('Enter a whole number for the order limit.', 'order-limit')
    for (const { key, name, price, stock } of items) {
      if (!name.trim()) return problem('Give every item a name.', `${key}-name`, key)
      if (!toCents(price)) return problem(`Enter a price for ${name.trim()}, like 15.`, `${key}-price`, key)
      if (!isWhole(stock)) return problem(`Enter the portions for ${name.trim()}, like 20.`, `${key}-stock`, key)
    }
    onSave(body, publish)
  }

  const addItem = () => {
    const item = newItem()
    setItems([...items, item])
    editor.goTo(`${item.key}-name`, { key: item.key })
  }

  if (week.status === 'closed') return <p className="panel">This week is closed, so it cannot change.</p>

  return (
    <>
      <section className="panel">
        <h2>Orders and pickup</h2>
        <div className="price-fields">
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
        <p className="muted">Orders taken so far: {week.orders_held}</p>
        <fieldset className="dish-picks">
          <legend>Pickup days</legend>
          {[0, 1, 2, 3, 4, 5, 6].map((offset) => {
            const day = addDays(week.week_start, offset)
            return (
              <label key={day} className="tick">
                <input
                  type="checkbox"
                  checked={days.includes(day)}
                  onChange={(e) => setDays(e.target.checked ? [...days, day] : days.filter((d) => d !== day))}
                />
                {formatEventDate(day)}
              </label>
            )
          })}
        </fieldset>
      </section>

      <section className="dish-list" aria-labelledby="items-title">
        <h2 id="items-title" tabIndex={-1}>
          Menu items <span className="muted">({items.length})</span>
        </h2>
        {!items.length && <p className="muted">No items yet. Press Add item to start.</p>}
        {items.map((item) => (
          <DropItemEditor
            key={item.key}
            item={item}
            editor={editor}
            onChange={(update) => change(item.key, update)}
            onRemove={() => {
              setItems((old) => old.filter((other) => other.key !== item.key))
              editor.goTo('items-title')
            }}
          />
        ))}
      </section>

      <SaveBar error={error} saved={saved} dirty={dirty}>
        <button type="button" className="btn btn-plain" onClick={addItem}>
          Add item
        </button>
        <button
          type="button"
          className={week.status === 'live' ? 'btn btn-main' : 'btn btn-plain'}
          aria-disabled={busy}
          // The form fills again after saving, so this keeps the keyboard in place.
          autoFocus={Boolean(saved)}
          onClick={() => !busy && submit(false)}
        >
          {busy ? 'Saving...' : week.status === 'live' ? 'Save to site' : 'Save draft'}
        </button>
        {week.status === 'draft' && (
          <button
            type="button"
            className="btn btn-main"
            disabled={busy}
            onClick={() => setPublishing(true)}
          >
            Publish to site
          </button>
        )}
      </SaveBar>
      {publishing && (
        <section className="panel" role="alert">
          <h2>Publish this menu?</h2>
          <p>Customers will see it right away. The week that is live now closes for new orders.</p>
          <div className="actions">
            <button type="button" className="btn btn-plain" autoFocus onClick={() => setPublishing(false)}>
              Go back
            </button>
            <button type="button" className="btn btn-main" onClick={() => submit(true)}>
              Yes, publish it
            </button>
          </div>
        </section>
      )}
    </>
  )
}

export default DropMenu
