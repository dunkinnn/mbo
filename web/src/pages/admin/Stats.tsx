import type { ReactNode } from 'react'
import { card } from './styles.ts'

type Stat = { label: string; value: ReactNode; note: ReactNode }

// Shows the main numbers of a page as a row of cards.
function Stats({ label, stats }: { label: string; stats: Stat[] }) {
  return (
    <section aria-label={label}>
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 desk:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={`${card} p-4 sm:px-6 sm:py-5`}>
            <dt className="text-sm text-muted">{stat.label}</dt>
            <dd className="mt-1.5 text-[26px] leading-tight font-semibold tracking-tight tabular-nums wrap-anywhere sm:text-[32px]">
              {stat.value}
            </dd>
            <dd className="mt-2 text-sm text-muted">{stat.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default Stats
