import { initials } from '../../lib/format.ts'

// Shows a customer's name with their number under it.
function Person({ name, note }: { name: string; note: string }) {
  return (
    <span className="flex items-center gap-3">
      <span className="initials" aria-hidden="true">
        {initials(name)}
      </span>
      <span className="grid min-w-0">
        <strong className="font-semibold wrap-anywhere">{name}</strong>
        <span className="text-sm text-muted">{note}</span>
      </span>
    </span>
  )
}

export default Person
