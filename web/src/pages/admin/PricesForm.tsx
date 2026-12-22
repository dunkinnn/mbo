import { useState } from 'react'
import type { Tier } from '../../lib/api.ts'
import { toCents } from '../../lib/format.ts'
import { tierLabel } from '../../lib/tiers.ts'
import Card from './Card.tsx'
import SaveMessage from './SaveMessage.tsx'
import { columns } from './styles.ts'
import { useEditor } from './use-editor.ts'

export type Prices = { deposit_percent: number | null; lead_time_days: number | null; tiers: Tier[] }

const toText = (value: number | null) => (value === null ? '' : String(value))
// Returns null for an empty field, and NaN for text that is not a whole number.
const toWhole = (text: string) => {
  if (!text.trim()) return null
  return /^\d+$/.test(text.trim()) ? Number(text) : NaN
}

type Props = {
  menu: Prices
  busy: boolean
  error: string
  saved: string
  onSave: (body: unknown) => void
  onProblem: (text: string) => void
}

function PricesForm({ menu, busy, error, saved, onSave, onProblem }: Props) {
  const [deposit, setDeposit] = useState(toText(menu.deposit_percent))
  const [lead, setLead] = useState(toText(menu.lead_time_days))
  const [tiers, setTiers] = useState(() =>
    menu.tiers.map((tier) => ({
      tier,
      price: String(tier.price_per_head_cents / 100),
      mains: String(tier.mains_allowed),
      sides: String(tier.sides_allowed),
    })),
  )
  const changeTier = (index: number, update: { price?: string; mains?: string; sides?: string }) =>
    setTiers((old) => old.map((row, i) => (i === index ? { ...row, ...update } : row)))

  const body = {
    deposit_percent: toWhole(deposit),
    lead_time_days: toWhole(lead),
    tiers: tiers.map((row) => ({
      id: row.tier.id,
      price_per_head_cents: toCents(row.price),
      mains_allowed: toWhole(row.mains),
      sides_allowed: toWhole(row.sides),
    })),
  }
  const [before] = useState(() => JSON.stringify(body))
  const dirty = JSON.stringify(body) !== before
  const editor = useEditor(dirty, () => onProblem(''), saved && 'save-button')

  const problem = (text: string, field: string) => {
    onProblem(text)
    editor.goTo(field, { wrong: true })
  }

  const submit = () => {
    for (const { tier, price, mains, sides } of tiers) {
      const group = `${tierLabel(tier)} guests`
      if (!toCents(price)) return problem(`Enter a price for ${group}, like 35.`, `price-${tier.id}`)
      if (!toWhole(mains)) return problem(`Enter how many mains ${group} can pick, at least 1.`, `mains-${tier.id}`)
      if (!toWhole(sides)) return problem(`Enter how many sides ${group} can pick, at least 1.`, `sides-${tier.id}`)
    }
    if (Number.isNaN(toWhole(deposit))) return problem('Enter the deposit as a whole number, like 30.', 'deposit')
    if (Number.isNaN(toWhole(lead))) return problem('Enter the days ahead as a whole number, like 7.', 'lead-time')
    onSave(body)
  }

  return (
    <div className={columns}>
      <Card title="Price per person" note="What each guest group pays, and how many dishes that price includes.">
        <table className="price-table" aria-label="Price per person">
          <thead>
            <tr>
              <th scope="col">Guests</th>
              <th scope="col">Price ($)</th>
              <th scope="col">Mains included</th>
              <th scope="col">Sides included</th>
            </tr>
          </thead>
          <tbody>
            {tiers.map(({ tier, price, mains, sides }, index) => (
              <tr key={tier.id}>
                <th scope="row">{tierLabel(tier)}</th>
                <td>
                  <input
                    {...editor.field(`price-${tier.id}`)}
                    aria-label={`Price per person in dollars, ${tierLabel(tier)} guests`}
                    inputMode="decimal"
                    value={price}
                    onChange={(e) => changeTier(index, { price: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    {...editor.field(`mains-${tier.id}`)}
                    aria-label={`Mains included, ${tierLabel(tier)} guests`}
                    inputMode="numeric"
                    value={mains}
                    onChange={(e) => changeTier(index, { mains: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    {...editor.field(`sides-${tier.id}`)}
                    aria-label={`Sides included, ${tierLabel(tier)} guests`}
                    inputMode="numeric"
                    value={sides}
                    onChange={(e) => changeTier(index, { sides: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="Booking rules" note="These apply to new requests.">
        <label className="fld">
          Deposit (% of the total)
          <input
            {...editor.field('deposit')}
            inputMode="numeric"
            placeholder="Not set yet"
            value={deposit}
            onChange={(e) => setDeposit(e.target.value)}
          />
        </label>
        <label className="fld">
          Customers must book at least (days ahead)
          <input
            {...editor.field('lead-time')}
            inputMode="numeric"
            placeholder="Not set yet"
            value={lead}
            onChange={(e) => setLead(e.target.value)}
          />
        </label>
        <SaveMessage error={error} saved={saved} dirty={dirty} />
        <button
          type="button"
          id="save-button"
          className="btn btn-main"
          aria-disabled={busy}
          onClick={() => !busy && submit()}
        >
          {busy ? 'Saving...' : 'Save changes'}
        </button>
      </Card>
    </div>
  )
}

export default PricesForm
