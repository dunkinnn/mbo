import { limits } from '../../../../shared/booking.ts'
import { LOW_STOCK } from '../../lib/api.ts'
import PhotoPicker from './PhotoPicker.tsx'

export type ItemForm = {
  // Tells new items apart before they are saved.
  key: string
  id: number | null
  name: string
  description: string
  price: string
  stock: string
  held: number
  ordered: boolean
  active: boolean
  photo_url: string | null
}

const siteShows = ({ active, stock, held }: ItemForm) => {
  const left = Number(stock) - held
  if (!active) return 'Hidden'
  if (left <= 0) return 'Sold out'
  return left <= LOW_STOCK ? `Only ${left} left` : `${left} left`
}

type Props = { item: ItemForm; onChange: (change: Partial<ItemForm>) => void; onRemove: () => void }

function DropItemEditor({ item, onChange, onRemove }: Props) {
  return (
    <fieldset className="panel item-editor">
      <legend className="visually-hidden">{item.name || 'New item'}</legend>
      <PhotoPicker photo={item.photo_url} name={item.name} onChange={(photo_url) => onChange({ photo_url })} />
      <div className="item-fields">
        <label className="fld">
          Name
          <input
            value={item.name}
            maxLength={limits.item_name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </label>
        <label className="fld">
          Description
          <textarea
            rows={2}
            value={item.description}
            maxLength={limits.item_description}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </label>
        <div className="item-numbers">
          <label className="fld">
            Price ($)
            <input
              inputMode="decimal"
              value={item.price}
              onChange={(e) => onChange({ price: e.target.value })}
            />
          </label>
          <label className="fld">
            Portions
            <input
              inputMode="numeric"
              value={item.stock}
              onChange={(e) => onChange({ stock: e.target.value })}
            />
          </label>
        </div>
        <p className="muted">
          {item.held} ordered. Site shows: <strong>{siteShows(item)}</strong>
        </p>
        <div className="contact-buttons">
          <button type="button" className="btn btn-plain" onClick={() => onChange({ active: !item.active })}>
            {item.active ? 'Hide from site' : 'Show on site'}
          </button>
          <button
            type="button"
            className="btn btn-plain"
            onClick={() => onChange({ stock: String(item.held) })}
          >
            Mark sold out
          </button>
          {!item.ordered && (
            <button type="button" className="btn btn-danger" onClick={onRemove}>
              Remove
            </button>
          )}
        </div>
      </div>
    </fieldset>
  )
}

export default DropItemEditor
