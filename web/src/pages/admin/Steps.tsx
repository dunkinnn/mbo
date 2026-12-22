import { useId } from 'react'
import type { BookingStatus, OrderStatus } from '../../../../shared/status.ts'
import StatusBadge from './StatusBadge.tsx'

type Props = { title: string; steps: [BookingStatus | OrderStatus, string][] }

// Explains what happens at each status.
function Steps({ title, steps }: Props) {
  const id = useId()

  return (
    <section aria-labelledby={id} className="mt-2 grid gap-3">
      <h2 id={id}>{title}</h2>
      <ol className="flex flex-col gap-3 p-0 desk:flex-row">
        {steps.map(([status, text]) => (
          <li key={status} className="grid flex-1 content-start justify-items-start gap-2 border-t-2 border-line pt-3">
            <StatusBadge status={status} />
            <span className="text-sm text-muted">{text}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default Steps
