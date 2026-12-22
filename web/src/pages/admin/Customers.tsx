import { Link, useSearchParams } from 'react-router'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import PageTitle from './PageTitle.tsx'
import Person from './Person.tsx'
import SearchBox from './SearchBox.tsx'
import { cell, iconButton } from './styles.ts'
import { Empty, Table, TableCard, TableRow } from './Table.tsx'

type Customer = {
  id: number
  name: string
  phone: string
  email: string | null
  bookings: number
  orders: number
  total_cents: number
  last_day: string | null
}

const typeOf = ({ bookings, orders }: Customer) => {
  if (bookings && orders) return 'Catering + drops'
  if (bookings) return 'Catering'
  return orders ? 'Weekly drop' : 'Nothing confirmed yet'
}

// Someone with both kinds of order shows under Catering and Weekly drop.
const filters: { id: string; label: string; test: (customer: Customer) => boolean }[] = [
  { id: '', label: 'All customers', test: () => true },
  { id: 'catering', label: 'Catering', test: ({ bookings }) => bookings > 0 },
  { id: 'drop', label: 'Weekly drop', test: ({ orders }) => orders > 0 },
  { id: 'repeat', label: 'Ordered more than once', test: ({ bookings, orders }) => bookings + orders > 1 },
  { id: 'none', label: 'Nothing confirmed yet', test: ({ bookings, orders }) => bookings + orders === 0 },
]

function Customers() {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') ?? ''
  const filter = filters.find(({ id }) => id === params.get('show')) ?? filters[0]
  const request = useApi<{ customers: Customer[] }>(`/api/admin/customers?${new URLSearchParams({ q: search })}`)
  const found = request.data?.customers ?? []
  const customers = found.filter(filter.test)

  const show = (id: string) =>
    setParams((old) => {
      if (id) old.set('show', id)
      else old.delete('show')
      return old
    })

  return (
    <AdminLayout request={request}>
      <PageTitle title="Customers" note="Orders and totals count booked events and paid drop orders only." />

      <TableCard
        label="Customers"
        bar={
          <>
            <label className="fld w-full sm:w-auto">
              <span className="visually-hidden">Filter customers</span>
              <select value={filter.id} onChange={(e) => show(e.target.value)}>
                {filters.map(({ id, label, test }) => (
                  <option key={id} value={id}>
                    {label} ({found.filter(test).length})
                  </option>
                ))}
              </select>
            </label>
            <SearchBox label="Search customers by name or mobile" placeholder="Name or mobile" />
          </>
        }
      >
        {customers.length ? (
          <Table headings={['Customer', 'Type', 'Orders', 'Total', 'Next or last', 'Actions']}>
            {customers.map((customer) => (
              <TableRow key={customer.id}>
                <td className={cell}>
                  <Person name={customer.name} note={customer.phone} />
                </td>
                <td className={`${cell} row-start-2 text-muted desk:text-ink`}>{typeOf(customer)}</td>
                <td className={`${cell} row-start-2 text-right desk:text-left`}>
                  {customer.bookings + customer.orders}
                  <span className="desk:hidden"> confirmed</span>
                </td>
                <td className={`${cell} col-start-2 row-start-1 text-right desk:text-left`}>
                  <strong className="text-base tabular-nums">{formatMoney(customer.total_cents)}</strong>
                </td>
                <td className={`${cell} ${customer.last_day ? 'col-span-2' : 'max-desk:hidden'}`}>
                  <span className="text-muted desk:hidden">Next or last: </span>
                  {customer.last_day ? formatEventDate(customer.last_day) : '-'}
                </td>
                <td className={`${cell} col-span-2`}>
                  <span className="flex flex-wrap gap-2 desk:flex-nowrap desk:justify-end">
                    <a href={`tel:${customer.phone.replaceAll(' ', '')}`} className={iconButton}>
                      <ActionLabel action="Call" of={customer.name} />
                    </a>
                    {customer.email && (
                      <a href={`mailto:${customer.email}`} className={iconButton}>
                        <ActionLabel action="Email" of={customer.name} />
                      </a>
                    )}
                    <Link
                      to={`/admin/bookings?${new URLSearchParams({ q: customer.name })}`}
                      className={iconButton}
                    >
                      <ActionLabel action="Bookings" of={customer.name} />
                    </Link>
                  </span>
                </td>
              </TableRow>
            ))}
          </Table>
        ) : (
          <Empty
            icon={search ? 'search' : 'people'}
            title={search || filter.id ? 'No customers match' : 'No customers yet'}
            text={
              search || filter.id
                ? 'Try another filter, or check the name or number.'
                : 'Everyone who books or orders shows here.'
            }
          />
        )}
      </TableCard>
    </AdminLayout>
  )
}

export default Customers
