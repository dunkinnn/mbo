import { useRef, useState } from 'react'
import { limits } from '../../../../shared/booking.ts'
import type { Dish } from '../../lib/api.ts'
import { toCents } from '../../lib/format.ts'
import { priceText, type ListDish } from './dishes.ts'
import ItemDialog from './ItemDialog.tsx'
import PhotoPicker from './PhotoPicker.tsx'
import { useAction } from './use-action.ts'

type Props = {
  // Empty for a new dish.
  dish?: ListDish
  kind: Dish['kind']
  onSaved: () => void
  onClose: () => void
}

// Adds a dish to the menu list or changes one, and saves it straight away.
function DishDialog({ dish, kind: firstKind, onSaved, onClose }: Props) {
  const [name, setName] = useState(dish?.name ?? '')
  const [description, setDescription] = useState(dish?.description ?? '')
  const [photo, setPhoto] = useState(dish?.photo_url ?? null)
  const [kind, setKind] = useState(dish?.kind ?? firstKind)
  const [price, setPrice] = useState(priceText(dish?.drop_price_cents ?? null))
  const [unit, setUnit] = useState(dish?.drop_unit ?? '')
  const nameField = useRef<HTMLInputElement>(null)
  const priceField = useRef<HTMLInputElement>(null)
  const { busy, error, send, setError } = useAction()
  const typeLocked = Boolean(dish?.active || dish?.used)

  const save = async () => {
    if (!name.trim()) {
      setError('Give the dish a name.')
      return nameField.current?.focus()
    }
    if (price.trim() && !toCents(price)) {
      setError('Enter the price like 15, or leave it empty.')
      return priceField.current?.focus()
    }
    const body = {
      kind,
      item_name: name.trim(),
      item_description: description.trim(),
      photo_url: photo,
      drop_price_cents: price.trim() ? toCents(price) : null,
      drop_unit: unit.trim(),
    }
    const saved = dish
      ? await send(`/dishes/${dish.id}`, body, { title: 'Changes saved', focus: `dish-${dish.id}` })
      : await send('/dishes', body, {
          title: 'Dish added',
          text: `${name.trim()} is in the menu list now.`,
          focus: `${kind}-title`,
        })
    if (saved) onSaved()
  }

  return (
    <ItemDialog
      title={dish ? `Edit ${dish.name}` : 'New dish'}
      save={{ label: dish ? 'Save changes' : 'Add to menu list', busy, error, run: save }}
      onCancel={onClose}
    >
      <PhotoPicker photo={photo} name={name} onChange={setPhoto} />
      <div className="grid content-start gap-3.5">
        <label className="fld">
          Name
          <input ref={nameField} value={name} maxLength={limits.item_name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="fld">
          Description (optional)
          <textarea
            rows={3}
            value={description}
            maxLength={limits.item_description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <label className="fld">
            Type
            <select
              value={kind}
              disabled={typeLocked}
              onChange={(e) => setKind(e.target.value as Dish['kind'])}
            >
              <option value="main">Main</option>
              <option value="side">Side</option>
            </select>
          </label>
          <label className="fld">
            Weekly drop price ($, optional)
            <input ref={priceField} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
          <label className="fld sm:col-span-2">
            Price is for (optional)
            <input
              value={unit}
              placeholder="e.g. 5 serves or Per kg"
              maxLength={limits.drop_unit}
              onChange={(e) => setUnit(e.target.value)}
            />
          </label>
        </div>
        {typeLocked && (
          <p className="text-sm text-muted">The type cannot change while the dish is on the website or in a booking.</p>
        )}
      </div>
    </ItemDialog>
  )
}

export default DishDialog
