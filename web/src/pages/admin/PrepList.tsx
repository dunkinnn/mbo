import { useState } from 'react'
import { prepSteps } from '../../../../shared/owner.ts'
import { checkbox, choice } from './styles.ts'
import { useAction } from './use-action.ts'

// Without a booking the list shows, but nothing can be ticked.
type Props = { reference?: string; saved: string[]; heading?: 'h2' | 'h3' }

function PrepList({ reference, saved, heading: Heading = 'h3' }: Props) {
  const [done, setDone] = useState(saved)
  const { error, send } = useAction()

  // Ticks straight away, and goes back if it could not be saved.
  const tick = async (step: string, on: boolean) => {
    const set = (value: boolean) =>
      setDone((old) => (value ? [...old, step] : old.filter((other) => other !== step)))
    set(on)
    if (!(await send(`/bookings/${reference}/prep`, { step, done: on }))) set(!on)
  }

  return (
    <div className="grid gap-3">
      <Heading className="flex items-baseline justify-between gap-3">
        Prep checklist{' '}
        <span className="text-sm font-normal text-muted" role="status">
          {done.length} of {prepSteps.length} done
        </span>
      </Heading>
      <div className="h-2 overflow-hidden rounded-full bg-soft" aria-hidden="true">
        <div
          className="h-full rounded-full bg-blue transition-[width] motion-reduce:transition-none"
          style={{ width: `${(done.length / prepSteps.length) * 100}%` }}
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {prepSteps.map(({ id, label }) => (
          <label key={id} className={choice}>
            <input
              type="checkbox"
              className={checkbox}
              disabled={!reference}
              checked={done.includes(id)}
              onChange={(e) => tick(id, e.target.checked)}
            />
            <span className={done.includes(id) ? 'text-muted line-through' : undefined}>{label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default PrepList
