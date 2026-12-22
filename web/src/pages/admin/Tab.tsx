import { Link } from 'react-router'

type Props = { to: string; active: boolean; label: string; count?: number }

function Tab({ to, active, label, count }: Props) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`inline-flex min-h-11 flex-none items-center gap-2 rounded-xl px-3 text-sm font-semibold no-underline -outline-offset-3 ${
        active ? 'bg-ink text-white hover:text-white' : 'text-body hover:bg-cream hover:text-ink'
      }`}
    >
      {label}
      {count !== undefined && (
        <span className={`text-[13px] font-medium ${active ? 'text-white' : 'text-muted'}`}>{count}</span>
      )}
    </Link>
  )
}

export default Tab
