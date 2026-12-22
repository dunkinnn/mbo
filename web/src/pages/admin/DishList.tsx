import type { ReactNode } from 'react'
import { card } from './styles.ts'

type Props = { id: string; title: string; count: number; empty: string; children: ReactNode }

// Holds the dishes of one kind, and the title takes focus after one is removed.
function DishList({ id, title, count, empty, children }: Props) {
  return (
    <section className={`${card} overflow-hidden`} aria-labelledby={id}>
      <h2 id={id} tabIndex={-1} className="px-5 py-4">
        {title} <span className="font-normal text-muted">({count})</span>
      </h2>
      {!count && <p className="border-t border-line px-5 py-10 text-center text-muted">{empty}</p>}
      {children}
    </section>
  )
}

export default DishList
