import { LOW_STOCK } from '../../lib/api.ts'
import ItemCard from './ItemCard.tsx'
import type { SaveAction } from './ItemDialog.tsx'
import type { Editor } from './use-editor.ts'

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

type Props = {
  item: ItemForm
  editor: Editor
  save: SaveAction
  onChange: (change: Partial<ItemForm>) => void
  onDelete: () => void
}

function DropItemEditor({ item, editor, save, onChange, onDelete }: Props) {
  const shows = siteShows(item)

  return (
    <ItemCard
      item={item}
      editor={editor}
      status={shows}
      good={shows.endsWith('left')}
      save={save}
      onChange={onChange}
      // Ordered food that is already hidden has nothing left to do.
      onDelete={item.ordered && !item.active ? undefined : onDelete}
    >
      <div className="grid grid-cols-2 gap-3">
        <label className="fld">
          Price ($)
          <input
            {...editor.field(`${item.key}-price`)}
            inputMode="decimal"
            value={item.price}
            onChange={(e) => onChange({ price: e.target.value })}
          />
        </label>
        <label className="fld">
          Portions
          <input
            {...editor.field(`${item.key}-stock`)}
            inputMode="numeric"
            value={item.stock}
            onChange={(e) => onChange({ stock: e.target.value })}
          />
        </label>
      </div>
      <p className="text-muted">
        {item.held} ordered. Site shows: <strong>{shows}</strong>. It changes to Sold out by itself when every portion is ordered.
      </p>
      <button
        type="button"
        className="btn btn-plain justify-self-start"
        onClick={() => onChange({ active: !item.active })}
      >
        {item.active ? 'Hide from site' : 'Show on site'}
      </button>
    </ItemCard>
  )
}

export default DropItemEditor
