import { useState } from 'react'
import Icon from '../../components/Icon.tsx'
import { useApi, type Dish } from '../../lib/api.ts'
import AdminLayout from './AdminLayout.tsx'
import DishDialog from './DishDialog.tsx'
import { kinds, type ListDish } from './dishes.ts'
import DishList from './DishList.tsx'
import ItemRow from './ItemRow.tsx'
import { useModal } from './modal.ts'
import PageTitle from './PageTitle.tsx'
import { useAction } from './use-action.ts'

type Open = { dish?: ListDish; kind: Dish['kind'] }

function MenuList() {
  const request = useApi<{ dishes: ListDish[] }>('/api/admin/dishes')
  const { busy, error, send } = useAction(request.reload)
  const { ask } = useModal()
  const [open, setOpen] = useState<Open>()
  const dishes = request.data?.dishes ?? []

  const remove = async ({ id, name, kind, active }: ListDish) => {
    const last = active && dishes.filter((dish) => dish.kind === kind && dish.active).length === 1
    const effect = last
      ? `It is the last ${kind} on the website, so nobody can book catering until you add another one.`
      : active
        ? 'It also comes off the website.'
        : ''
    const text = `${effect} This cannot be undone.`.trim()
    if (busy || !(await ask({ title: `Delete ${name}?`, text, yes: 'Delete', danger: true }))) return
    send(`/dishes/${id}/delete`, {}, {
      title: 'Dish deleted',
      text: `${name} is no longer in the menu list.`,
      focus: `${kind}-title`,
    })
  }

  return (
    <AdminLayout request={request}>
      <PageTitle
        title="Menu list"
        note="Add each dish once, then pick it in Menu & prices or the weekly drop menu."
      />
      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}
      <div className="grid items-start gap-5 min-[81.25rem]:grid-cols-2">
        {kinds.map(({ kind, title, one }) => {
          const list = dishes.filter((dish) => dish.kind === kind)
          return (
            <DishList
              key={kind}
              id={`${kind}-title`}
              title={title}
              count={list.length}
              empty={`No ${title.toLowerCase()} yet. Press Add ${one} to start.`}
              action={
                <button type="button" className="btn btn-plain gap-1 px-4" onClick={() => setOpen({ kind })}>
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
                  onEdit={() => setOpen({ dish, kind })}
                  onDelete={() => remove(dish)}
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
          onClose={() => setOpen(undefined)}
          onSaved={() => {
            setOpen(undefined)
            request.reload()
          }}
        />
      )}
    </AdminLayout>
  )
}

export default MenuList
