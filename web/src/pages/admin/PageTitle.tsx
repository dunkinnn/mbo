import type { ReactNode } from 'react'

type Props = { title: string; note?: ReactNode; badge?: ReactNode; children?: ReactNode }

function PageTitle({ title, note, badge, children }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 tabIndex={-1} className="wrap-anywhere">{title}</h1>
          {badge}
        </div>
        {note && <p className="mt-0.5 text-muted">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5 empty:hidden sm:ml-auto">{children}</div>}
    </div>
  )
}

export default PageTitle
