import type { ReactNode } from 'react'

type Props = { error: string; saved: string; dirty: boolean; children: ReactNode }

// Stays in view, so adding and saving never need a long scroll.
function SaveBar({ error, saved, dirty, children }: Props) {
  const tone = error ? 'admin-error' : dirty ? 'text-muted' : 'admin-saved'

  return (
    <div className="sticky bottom-3 z-1 flex flex-wrap items-center justify-end gap-2 rounded-2xl border border-line bg-surface p-2.5 shadow-[0_8px_24px_rgb(0_0_0/12%)]">
      <p id="save-message" className={`flex-[1_1_200px] pl-2 empty:hidden ${tone}`}>
        {error || (dirty ? 'Changes not saved yet' : saved)}
      </p>
      {children}
    </div>
  )
}

export default SaveBar
