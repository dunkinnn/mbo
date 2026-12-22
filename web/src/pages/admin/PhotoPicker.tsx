import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { photoSrc } from '../../lib/api.ts'
import { shrinkPhoto } from '../../lib/shrink-photo.ts'
import { useAction } from './use-action.ts'

type Props = { photo: string | null; name: string; round?: boolean; onChange: (photo: string) => void }

function PhotoPicker({ photo, name, round, onChange }: Props) {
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
    <div className={round ? 'flex flex-wrap items-center gap-4' : 'grid content-start gap-3'}>
      {photo ? (
        <img
          src={photoSrc(photo)}
          alt=""
          className={`object-cover ${round ? 'size-16 rounded-full' : 'aspect-[4/3] w-full rounded-xl'}`}
        />
      ) : (
        <span className="grid aspect-[4/3] w-full place-content-center justify-items-center gap-1 rounded-xl border border-dashed border-line-strong text-sm text-muted">
          <Icon name="image" size={24} />
          No photo yet
        </span>
      )}
      <label className="btn btn-plain relative focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-blue">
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
