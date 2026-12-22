import ActionLabel from './ActionLabel.tsx'
import ItemPhoto from './ItemPhoto.tsx'
import { iconButton } from './styles.ts'

type Props = {
  id: string
  name: string
  description: string | null
  photo: string | null
  status?: string
  // Colours the status green when customers can see and order it.
  good?: boolean
  onEdit: () => void
  onDelete?: () => void
}

function ItemRow({ id, name, description, photo, status, good, onEdit, onDelete }: Props) {
  return (
    <div className="flex items-center gap-3.5 border-t border-line px-5 py-3">
      <ItemPhoto photo={photo} />
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
        <p className="grid min-w-0 flex-1 basis-40">
          <strong className="font-semibold wrap-anywhere">{name}</strong>
          <span className="truncate text-sm text-muted">{description}</span>
        </p>
        {status && <span className={good ? 'badge badge-booked' : 'badge'}>{status}</span>}
      </div>
      <span className="grid flex-none auto-cols-[44px] grid-flow-col gap-2 max-desk:[&_.action-name]:sr-only">
        <button type="button" id={id} className={iconButton} onClick={onEdit}>
          <ActionLabel action="Edit" of={name} />
        </button>
        {onDelete && (
          <button
            type="button"
            className={`${iconButton} text-error! hover:border-error! hover:bg-(--error-soft)!`}
            onClick={onDelete}
          >
            <ActionLabel action="Delete" of={name} />
          </button>
        )}
      </span>
    </div>
  )
}

export default ItemRow
