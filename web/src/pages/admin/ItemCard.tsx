import { useState, type ReactNode } from 'react'
import { limits } from '../../../../shared/booking.ts'
import Icon from '../../components/Icon.tsx'
import { photoSrc } from '../../lib/api.ts'
import ActionLabel from './ActionLabel.tsx'
import ItemDialog, { type SaveAction } from './ItemDialog.tsx'
import PhotoPicker from './PhotoPicker.tsx'
import { iconButton } from './styles.ts'
import type { Editor } from './use-editor.ts'

type Item = { key: string; name: string; description: string; photo_url: string | null }

type Props<T extends Item> = {
  item: T
  editor: Editor
  status: string
  // Colours the status green when customers can see and order it.
  good: boolean
  save: SaveAction
  onChange: (change: Partial<T>) => void
  onRemove: () => void
  children: ReactNode
}

// Shows one line for each item, and its edit button opens the rest.
function ItemCard<T extends Item>({ item, editor, status, good, save, onChange, onRemove, children }: Props<T>) {
  const open = editor.openKey === item.key
  // Cancel goes back to this copy, and a new item is empty here.
  const [before, setBefore] = useState(item)
  const change = (update: Partial<Item>) => onChange(update as Partial<T>)

  const cancel = () => {
    if (!before.name) return onRemove()
    onChange(before)
    editor.close()
  }

  return (
    <div className="flex items-center gap-3.5 border-t border-line px-5 py-3">
      {item.photo_url ? (
        <img src={photoSrc(item.photo_url)} alt="" className="size-12 flex-none rounded-lg object-cover" />
      ) : (
        <span className="grid size-12 flex-none place-items-center rounded-lg bg-soft text-muted">
          <Icon name="image" />
          <span className="visually-hidden">No photo</span>
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <p className="grid min-w-0 flex-1 basis-40">
          <strong className="font-semibold wrap-anywhere">{item.name || 'New item'}</strong>
          <span className="truncate text-sm text-muted">{item.description}</span>
        </p>
        <span className={good ? 'badge badge-booked' : 'badge'}>{status}</span>
      </div>
      <span className="flex w-11 flex-none max-desk:[&_.action-name]:sr-only">
        <button
          type="button"
          id={`${item.key}-edit`}
          className={iconButton}
          onClick={() => {
            setBefore(item)
            editor.open(item.key)
          }}
        >
          <ActionLabel action="Edit" of={item.name || 'new item'} />
        </button>
      </span>
      {open && (
        <ItemDialog title={before.name ? `Edit ${before.name}` : 'New item'} save={save} onCancel={cancel}>
          <PhotoPicker photo={item.photo_url} name={item.name} onChange={(photo_url) => change({ photo_url })} />
          <div className="grid content-start gap-3.5">
            <label className="fld">
              Name
              <input
                {...editor.field(`${item.key}-name`)}
                value={item.name}
                maxLength={limits.item_name}
                onChange={(e) => change({ name: e.target.value })}
              />
            </label>
            <label className="fld">
              Description (optional)
              <textarea
                rows={3}
                value={item.description}
                maxLength={limits.item_description}
                onChange={(e) => change({ description: e.target.value })}
              />
            </label>
            {children}
          </div>
        </ItemDialog>
      )}
    </div>
  )
}

export default ItemCard
