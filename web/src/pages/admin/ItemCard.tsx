import type { ReactNode } from 'react'
import { limits } from '../../../../shared/booking.ts'
import Icon from '../../components/Icon.tsx'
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
    <details
      className="border-t border-line"
      open={open}
      onToggle={(e) => editor.toggle(item.key, e.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3.5 px-5 py-3 -outline-offset-3 hover:bg-cream [&::-webkit-details-marker]:hidden">
        {item.photo_url ? (
          <img src={photoSrc(item.photo_url)} alt="" className="size-12 flex-none rounded-lg object-cover" />
        ) : (
          <span className="grid size-12 flex-none place-items-center rounded-lg bg-soft text-muted">
            <Icon name="image" />
            <span className="visually-hidden">No photo</span>
          </span>
        )}
        <span className="grid min-w-0 flex-1">
          <strong className="font-semibold wrap-anywhere">{item.name || 'New item'}</strong>
          <span className="truncate text-sm text-muted">{item.description}</span>
        </span>
        <span className={good ? 'badge badge-booked' : 'badge'}>{status}</span>
        <span className="visually-hidden">{open ? 'Close' : 'Edit'}</span>
        <Icon
          name="chevron"
          className={`flex-none text-muted transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
        />
      </summary>
      <div className="grid gap-5 border-t border-line bg-cream p-5 sm:grid-cols-[180px_minmax(0,1fr)]">
        <PhotoPicker photo={item.photo_url} name={item.name} onChange={(photo_url) => onChange({ photo_url })} />
        <div className="grid content-start gap-3.5">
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
