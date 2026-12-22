import type { ReactNode } from 'react'
import { card } from './styles.ts'

type Stat = { label: string; value: ReactNode; note?: ReactNode }

// Shows the main numbers of a page in one row.
function Stats({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <section aria-label={label} className={`${card} overflow-hidden`}>
      <dl className="flex flex-wrap gap-px bg-line">
        {stats.map((stat) => (
          <div key={stat.label} className="flex-1 basis-36 bg-surface px-5 py-4">
            <dt className="text-sm text-muted">{stat.label}</dt>
            <dd className="text-[26px] leading-tight font-semibold tracking-tight tabular-nums">{stat.value}</dd>
            {stat.note && <dd className="mt-0.5 text-sm text-muted">{stat.note}</dd>}
          </div>
        ))}
      </dl>
    </section>
  )
}

export default Stats
