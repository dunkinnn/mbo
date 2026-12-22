import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish } from '../../lib/api.ts'
import AdminLayout from './AdminLayout.tsx'
import DishDialog from './DishDialog.tsx'
import { focusTitle, kinds, type ListDish } from './dishes.ts'
import DishList from './DishList.tsx'
import ItemRow from './ItemRow.tsx'
import PageTitle from './PageTitle.tsx'
import { useAction } from './use-action.ts'

type Open = { dish?: ListDish; kind: Dish['kind'] }

function MenuList() {
  const request = useApi<{ dishes: ListDish[] }>('/api/admin/dishes')
  const { busy, error, send, setError } = useAction(request.reload)
  const [open, setOpen] = useState<Open>()
  const show = (next?: Open) => {
    setError('')
    setOpen(next)
  }

  const remove = async ({ id, name, kind }: ListDish) => {
    if (!window.confirm(`Remove ${name} from the menu list? This cannot be undone.`)) return
    if (!(await send(`/dishes/${id}/remove`))) return
    show()
    focusTitle(kind)
  }

  return (
    <AdminLayout request={request}>
      <PageTitle
        title="Menu list"
        note="Add each dish once, then pick it in Menu & prices or the weekly drop menu."
      />
      <div className="grid items-start gap-5 min-[81.25rem]:grid-cols-2">
        {kinds.map(({ kind, title, one }) => {
          const list = request.data?.dishes.filter((dish) => dish.kind === kind) ?? []
          return (
            <DishList
              key={kind}
              id={`${kind}-title`}
              title={title}
              count={list.length}
              empty={`No ${title.toLowerCase()} yet. Press Add ${one} to start.`}
              action={
                <button type="button" className="btn btn-plain gap-1 px-4" onClick={() => show({ kind })}>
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
                  status={dish.active ? 'On website' : undefined}
                  good
                  onEdit={() => show({ dish, kind })}
                />
              ))}
            </DishList>
          )
        })}
      </div>
      {open && (
        <DishDialog
          dish={open.dish}
          kind={open.kind}
          onClose={() => show()}
          onSaved={() => {
            show()
            request.reload()
          }}
        >
          {open.dish &&
            (open.dish.used || open.dish.active ? (
              <p className="text-sm text-muted">
                {open.dish.used
                  ? 'This dish is in a booking, so it stays in the list.'
                  : 'This dish is on the website. Take it off in Menu & prices before you remove it.'}
              </p>
            ) : (
              <button
                type="button"
                className="btn btn-danger justify-self-start"
                disabled={busy}
                onClick={() => open.dish && remove(open.dish)}
              >
                Remove from list
              </button>
            ))}
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
        </DishDialog>
      )}
    </AdminLayout>
  )
}

export default MenuList
