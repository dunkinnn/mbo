import { useState } from 'react'
import { photoSrc } from '../../lib/api.ts'
import { shrinkPhoto } from '../../lib/shrink-photo.ts'
import { useAction } from './use-action.ts'

type Props = { photo: string | null; name: string; onChange: (photo: string) => void }

function PhotoPicker({ photo, name, onChange }: Props) {
  const [problem, setProblem] = useState('')
  const { busy, error, send } = useAction()

  const upload = async (file: File | undefined) => {
    if (!file) return
    setProblem('')
    const small = await shrinkPhoto(file)
    if (!small) return setProblem('That photo could not be opened. Try a JPG or PNG.')
    const form = new FormData()
    form.set('photo', small, 'photo.jpg')
    const saved = await send<{ photo_url: string }>('/photos', form)
    if (saved) onChange(saved.photo_url)
  }

  return (
    <div className="item-photo">
      {photo ? <img src={photoSrc(photo)} alt="" /> : <div>No photo yet</div>}
      <label className="btn btn-plain">
        {busy ? 'Uploading...' : photo ? 'Change photo' : 'Add photo'}
        <span className="visually-hidden"> of {name || 'new item'}</span>
        <input
          type="file"
          accept="image/*"
          className="visually-hidden"
          disabled={busy}
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </label>
      {(problem || error) && (
        <p className="admin-error" role="alert">
          {problem || error}
        </p>
      )}
    </div>
  )
}

export default PhotoPicker
