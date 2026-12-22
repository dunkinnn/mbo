import type { PickedDish } from './bookings.ts'
import { checkbox, choice } from './styles.ts'

const groups = [
  { kind: 'main', title: 'Mains' },
  { kind: 'side', title: 'Sides' },
] as const

type Props = {
  dishes: PickedDish[]
  picked: number[]
  // How many of each kind the price includes.
  allowed: Record<PickedDish['kind'], number>
  guests: number
  onChange: (ids: number[]) => void
}

function DishPicks({ dishes, picked, allowed, guests, onChange }: Props) {
  return groups.map(({ kind, title }) => (
    <fieldset key={kind} className="flex flex-wrap gap-2">
      <legend className="mb-2">
        {title}{' '}
        <span className="text-muted">
          ({allowed[kind]} included for {guests} guests)
        </span>
      </legend>
      {!dishes.some((dish) => dish.kind === kind) && (
        <p className="text-sm text-muted">No {title.toLowerCase()} yet. Add them in Menu & prices.</p>
      )}
      {dishes
        .filter((dish) => dish.kind === kind)
        .map((dish) => (
          <label key={dish.id} className={choice}>
            <input
              type="checkbox"
              className={checkbox}
              checked={picked.includes(dish.id)}
              onChange={(e) =>
                onChange(e.target.checked ? [...picked, dish.id] : picked.filter((id) => id !== dish.id))
              }
            />
            {dish.name}
          </label>
        ))}
    </fieldset>
  ))
}

export default DishPicks
