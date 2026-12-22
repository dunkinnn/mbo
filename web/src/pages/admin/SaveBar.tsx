import type { ReactNode } from 'react'

type Props = { error: string; saved: string; dirty: boolean; children: ReactNode }

function SaveBar({ error, saved, dirty, children }: Props) {
  const tone = error ? 'admin-error' : dirty ? 'muted' : 'admin-saved'

  return (
    <div className="save-bar">
      <p id="save-message" className={tone}>
        {error || (dirty ? 'Changes not saved yet' : saved)}
      </p>
      {children}
    </div>
  )
}

export default SaveBar
