import Icon from '../../components/Icon.tsx'
import { photoSrc } from '../../lib/api.ts'

function ItemPhoto({ photo }: { photo: string | null }) {
  if (photo) return <img src={photoSrc(photo)} alt="" className="size-12 flex-none rounded-lg object-cover" />
  return (
    <span className="grid size-12 flex-none place-items-center rounded-lg bg-soft text-muted">
      <Icon name="image" />
      <span className="visually-hidden">No photo</span>
    </span>
  )
}

export default ItemPhoto
