import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish } from '../../lib/api.ts'
import AdminLayout from './AdminLayout.tsx'
import DishDialog from './DishDialog.tsx'
import { kinds, lastWarning, type ListDish } from './dishes.ts'
import DishList from './DishList.tsx'
import DishPicker from './DishPicker.tsx'
import ItemRow from './ItemRow.tsx'
import { useModal } from './modal.ts'
import PageTitle from './PageTitle.tsx'
import PricesForm, { type Prices } from './PricesForm.tsx'
import { useAction } from './use-action.ts'

function MenuPrices() {
  const request = useApi<Prices & { dishes: ListDish[] }>('/api/admin/menu')
  const { busy, error, send, setError } = useAction(request.reload)

  const save = (body: unknown) =>
    send('/menu', body, { title: 'Changes saved', text: 'The website is updated.', focus: 'save-button' })

  return (
    <AdminLayout request={request}>
      <PageTitle
        title="Menu and prices"
        note="Saved changes show on the website straight away. Old bookings keep their price."
      />
      {request.data && (
        <>
          {/* Saved prices come back changed, and the new key fills the form again. */}
          <PricesForm
            key={JSON.stringify({ ...request.data, dishes: undefined })}
            menu={request.data}
            busy={busy}
            error={error}
            onSave={save}
            onProblem={setError}
          />
          <WebsiteDishes dishes={request.data.dishes} onChange={request.reload} />
        </>
      )}
      <p className="visually-hidden" aria-live="polite">
        {error}
      </p>
    </AdminLayout>
  )
}

// Picks which dishes from the menu list customers can book, and saves straight away.
function WebsiteDishes({ dishes, onChange }: { dishes: ListDish[]; onChange: () => void }) {
  const { busy, error, send, setError } = useAction(onChange)
  const { ask } = useModal()
  const [adding, setAdding] = useState<Dish['kind']>()
  const [editing, setEditing] = useState<ListDish>()

  const close = () => {
    setError('')
    setAdding(undefined)
    setEditing(undefined)
  }

  const add = async (ids: number[], kind: Dish['kind']) => {
    const success = {
      title: 'Added to the website',
      text: 'Customers can pick it when they book.',
      focus: `${kind}-title`,
    }
    if (await send('/dishes/website', { ids, active: true }, success)) close()
  }

  const remove = async (dish: ListDish) => {
    const { id, name, kind } = dish
    const text = `${lastWarning(dishes, dish)} It stays in the menu list, so you can add it again.`.trim()
    if (busy || !(await ask({ title: `Delete ${name} from the website?`, text, yes: 'Delete', danger: true }))) return
    send('/dishes/website', { ids: [id], active: false }, {
      title: 'Taken off the website',
      text: `${name} is still in the menu list.`,
      focus: `${kind}-title`,
    })
  }

  return (
    <>
      {error && !adding && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <div className="grid items-start gap-5 min-[81.25rem]:grid-cols-2">
        {kinds.map(({ kind, title, one }) => {
          const list = dishes.filter((dish) => dish.kind === kind && dish.active)
          return (
            <DishList
              key={kind}
              id={`${kind}-title`}
              title={title}
              count={list.length}
              empty={`No ${title.toLowerCase()} yet. Press Add ${one} to pick from the menu list.`}
              action={
                <button type="button" className="btn btn-plain gap-1 px-4" onClick={() => setAdding(kind)}>
                  <Icon name="plus" size={16} />
                  Add {one}
                </button>
              }
            >
              {list.map((dish) => (
                <ItemRow
                  key={dish.id}
                  id={`dish-${dish.id}`}
                  name={dish.name}
                  description={dish.description}
                  photo={dish.photo_url}
                  onEdit={() => setEditing(dish)}
                  onDelete={() => remove(dish)}
                />
              ))}
            </DishList>
          )
        })}
      </div>
      {adding && (
        <DishPicker
          title={adding === 'main' ? 'Add mains' : 'Add sides'}
          kind={adding}
          busy={busy}
          error={error}
          isAdded={(dish) => Boolean(dish.active)}
          onAdd={(picks) => add(picks.map(({ dish }) => dish.id), adding)}
          onClose={close}
        />
      )}
      {editing && (
        <DishDialog
          dish={editing}
          kind={editing.kind}
          onClose={close}
          onSaved={() => {
            close()
            onChange()
          }}
        />
      )}
    </>
  )
}

export default MenuPrices
