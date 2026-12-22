import { useState, type ReactNode } from 'react'
import { limits } from '../../../../shared/booking.ts'
import ItemDialog, { type SaveAction } from './ItemDialog.tsx'
import ItemRow from './ItemRow.tsx'
import PhotoPicker from './PhotoPicker.tsx'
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
  onDelete?: () => void
  children: ReactNode
}

// Shows one line for each item, and its edit button opens the rest.
function ItemCard<T extends Item>({ item, editor, status, good, save, onChange, onDelete, children }: Props<T>) {
  const open = editor.openKey === item.key
  // Cancel goes back to this copy.
  const [before, setBefore] = useState(item)
  const change = (update: Partial<Item>) => onChange(update as Partial<T>)

  const cancel = () => {
    onChange(before)
    editor.close()
  }

  return (
    <>
      <ItemRow
        id={`${item.key}-edit`}
        name={item.name}
        description={item.description}
        photo={item.photo_url}
        status={status}
        good={good}
        onEdit={() => {
          setBefore(item)
          editor.open(item.key)
        }}
        onDelete={onDelete}
      />
      {open && (
        <ItemDialog title={`Edit ${before.name}`} save={save} onCancel={cancel}>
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
    </>
  )
}

export default ItemCard
