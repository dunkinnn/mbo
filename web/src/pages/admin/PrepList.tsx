import { useState } from 'react'
import { prepSteps } from '../../../../shared/owner.ts'
import { useAction } from './use-action.ts'

// Without a booking the list shows, but nothing can be ticked.
type Props = { reference?: string; saved: string[] }

function PrepList({ reference, saved }: Props) {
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
    <div className="prep">
      <h2>
        Prep checklist{' '}
        <span className="muted" role="status">
          {done.length} of {prepSteps.length} done
        </span>
      </h2>
      <progress max={prepSteps.length} value={done.length} aria-hidden="true" />
      <div className="prep-jobs">
        {prepSteps.map(({ id, label }) => (
          <label key={id} className="tick">
            <input
              type="checkbox"
              disabled={!reference}
              checked={done.includes(id)}
              onChange={(e) => tick(id, e.target.checked)}
            />
            <span>{label}</span>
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
