import type { ReactNode } from 'react'
import { limits } from '../../../../shared/booking.ts'
import { photoSrc } from '../../lib/api.ts'
import PhotoPicker from './PhotoPicker.tsx'
import type { Editor } from './use-editor.ts'

type Item = { key: string; name: string; description: string; photo_url: string | null }

type Props = {
  item: Item
  editor: Editor
  status: string
  // Colours the status green when customers can see and order it.
  good: boolean
  onChange: (change: Partial<Omit<Item, 'key'>>) => void
  children: ReactNode
}

// Shows one line for each item, and opens to edit it.
function ItemCard({ item, editor, status, good, onChange, children }: Props) {
  const open = editor.openKey === item.key

  return (
    <details className="item-card" open={open} onToggle={(e) => editor.toggle(item.key, e.currentTarget.open)}>
      <summary>
        {item.photo_url ? <img src={photoSrc(item.photo_url)} alt="" /> : <span className="item-thumb">No photo</span>}
        <span className="item-about">
          <strong>{item.name || 'New item'}</strong>
          <span className="muted">{item.description}</span>
        </span>
        <span className={good ? 'badge badge-booked' : 'badge'}>{status}</span>
        <span className="item-toggle">{open ? 'Close' : 'Edit'}</span>
      </summary>
      <div className="item-editor">
        <PhotoPicker photo={item.photo_url} name={item.name} onChange={(photo_url) => onChange({ photo_url })} />
        <div className="item-fields">
          <label className="fld">
            Name
            <input
              {...editor.field(`${item.key}-name`)}
              value={item.name}
              maxLength={limits.item_name}
              onChange={(e) => onChange({ name: e.target.value })}
            />
          </label>
          <label className="fld">
            Description (optional)
            <textarea
              rows={2}
              value={item.description}
              maxLength={limits.item_description}
              onChange={(e) => onChange({ description: e.target.value })}
            />
          </label>
          {children}
        </div>
      </div>
    </details>
  )
}

export default ItemCard
