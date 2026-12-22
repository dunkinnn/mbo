import { formatMoney } from '../../lib/format.ts'

type Props = { now: number; before: number; since: string; money?: boolean }

// Compares a number with the one before it, and money as a percentage when it can.
function Trend({ now, before, since, money }: Props) {
  const change = now - before
  if (!change) return <>Same as {since}</>

  const size = Math.abs(change)
  const percent = before ? `${Math.round((size / before) * 1000) / 10}%` : formatMoney(size)
  return (
    <>
      <span className={`font-semibold ${change > 0 ? 'text-good' : 'text-error'}`}>
        <span aria-hidden="true">{change > 0 ? '▲ +' : '▼ −'}</span>
        <span className="visually-hidden">{change > 0 ? 'Up ' : 'Down '}</span>
        {money ? percent : size}
      </span>{' '}
      vs {since}
    </>
  )
}

export default Trend
