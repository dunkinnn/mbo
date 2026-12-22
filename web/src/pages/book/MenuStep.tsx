import { photoSrc, type Dish, type Tier } from '../../lib/api.ts'
import { formatMoney } from '../../lib/format.ts'

type GroupProps = {
  title: string
  dishes: Dish[]
  picked: Dish[]
  max: number
  onChange: (ids: number[]) => void
}

function DishGroup({ title, dishes, picked, max, onChange }: GroupProps) {
  const ids = picked.map((dish) => dish.id)

  return (
    <fieldset>
      <legend className="dish-legend">
        <span>
          {title} <span>(pick up to {max})</span>
        </span>
        <span aria-live="polite">
          {picked.length} of {max} chosen
        </span>
      </legend>
      <div className="dish-grid">
        {dishes.map((dish) => {
          const on = ids.includes(dish.id)
          return (
            <button
              key={dish.id}
              type="button"
              className="dish"
              aria-pressed={on}
              disabled={!on && picked.length >= max}
              onClick={() => onChange(on ? ids.filter((id) => id !== dish.id) : [...ids, dish.id])}
            >
              {dish.photo_url ? (
                <img src={photoSrc(dish.photo_url)} alt="" />
              ) : (
                <span className="photo-slot">{dish.name} photo</span>
              )}
              <strong>{dish.name}</strong>
              <span>{dish.description}</span>
              <small>Selected</small>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

type Props = {
  tier: Tier
  guests: number
  dishes: Dish[]
  mains: Dish[]
  sides: Dish[]
  showError: boolean
  onChange: (picks: { mains?: number[]; sides?: number[] }) => void
}

function MenuStep({ tier, guests, dishes, mains, sides, showError, onChange }: Props) {
  return (
    <>
      <p className="book-note">
        For <strong>{guests} guests</strong> at{' '}
        <strong>{formatMoney(tier.price_per_head_cents)} per head</strong> you can pick{' '}
        <strong>{tier.mains_allowed} mains</strong> and <strong>{tier.sides_allowed} sides</strong>.
        More guests unlock more choices and a lower price per head.
      </p>
      <DishGroup
        title="Mains"
        dishes={dishes.filter((dish) => dish.kind === 'main')}
        picked={mains}
        max={tier.mains_allowed}
        onChange={(ids) => onChange({ mains: ids })}
      />
      <DishGroup
        title="Sides"
        dishes={dishes.filter((dish) => dish.kind === 'side')}
        picked={sides}
        max={tier.sides_allowed}
        onChange={(ids) => onChange({ sides: ids })}
      />
      {showError && (
        <p className="field-error" role="alert">
          Error: pick at least 1 main and 1 side.
        </p>
      )}
    </>
  )
}

export default MenuStep
