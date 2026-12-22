import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish } from '../../lib/api.ts'
import AdminLayout from './AdminLayout.tsx'
import DishDialog from './DishDialog.tsx'
import { focusTitle, kinds, type ListDish } from './dishes.ts'
import DishList from './DishList.tsx'
import DishPicker from './DishPicker.tsx'
import ItemRow from './ItemRow.tsx'
import PageTitle from './PageTitle.tsx'
import PricesForm, { type Prices } from './PricesForm.tsx'
import { useAction } from './use-action.ts'

function MenuPrices() {
  const request = useApi<Prices & { dishes: ListDish[] }>('/api/admin/menu')
  const { busy, error, send, setError } = useAction(request.reload)
  const [saved, setSaved] = useState('')

  const save = async (body: unknown) => {
    setSaved('')
    if (await send('/menu', body)) setSaved('Saved. The website is updated.')
  }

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
            saved={saved}
            onSave={save}
            onProblem={(text) => {
              setSaved('')
              setError(text)
            }}
          />
          <WebsiteDishes dishes={request.data.dishes} onChange={request.reload} />
        </>
      )}
      {/* Stays on the page while the form fills again, so screen readers hear the message. */}
      <p className="visually-hidden" aria-live="polite">
        {error || saved}
      </p>
    </AdminLayout>
  )
}

// Picks which dishes from the menu list customers can book, and saves straight away.
function WebsiteDishes({ dishes, onChange }: { dishes: ListDish[]; onChange: () => void }) {
  const { busy, error, send, setError } = useAction(onChange)
  const [adding, setAdding] = useState<Dish['kind']>()
  const [editing, setEditing] = useState<ListDish>()

  const close = () => {
    setError('')
    setAdding(undefined)
    setEditing(undefined)
  }

  const show = async (ids: number[], kind: Dish['kind'], active: boolean) => {
    if (!(await send('/dishes/website', { ids, active }))) return
    close()
    focusTitle(kind)
  }

  return (
    <>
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
          onAdd={(picks) => show(picks.map(({ dish }) => dish.id), adding, true)}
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
        >
          <div className="grid justify-items-start gap-2">
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => show([editing.id], editing.kind, false)}>
              Take off the website
            </button>
            <p className="text-sm text-muted">It stays in the menu list, so you can add it again later.</p>
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
          </div>
        </DishDialog>
      )}
    </>
  )
}

export default MenuPrices
