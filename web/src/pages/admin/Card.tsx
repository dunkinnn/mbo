import { useId, type ReactNode } from 'react'
import { card } from './styles.ts'

type Props = {
  title: ReactNode
  note?: ReactNode
  // Shows across from the title.
  side?: ReactNode
  className?: string
  children: ReactNode
}

function Card({ title, note, side, className = '', children }: Props) {
  const id = useId()

  return (
    <section className={`${card} ${className}`} aria-labelledby={id}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-5">
        <div className="min-w-0">
          <h2 id={id}>{title}</h2>
          {note && <p className="text-sm text-muted">{note}</p>}
        </div>
        {side}
      </div>
      <div className="grid gap-4 p-5 pt-4">{children}</div>
    </section>
  )
}

export default Card
