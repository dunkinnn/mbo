import { Link, useSearchParams } from 'react-router'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import ActionLabel from './ActionLabel.tsx'
import AdminLayout from './AdminLayout.tsx'
import SearchBox from './SearchBox.tsx'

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
  { id: '', label: 'All', test: () => true },
  { id: 'catering', label: 'Catering', test: ({ bookings }) => bookings > 0 },
  { id: 'drop', label: 'Weekly drop', test: ({ orders }) => orders > 0 },
  { id: 'repeat', label: 'Ordered more than once', test: ({ bookings, orders }) => bookings + orders > 1 },
  { id: 'none', label: 'Nothing confirmed yet', test: ({ bookings, orders }) => bookings + orders === 0 },
]

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

function Customers() {
  const [params] = useSearchParams()
  const search = params.get('q') ?? ''
  const filter = filters.find(({ id }) => id === params.get('show')) ?? filters[0]
  const request = useApi<{ customers: Customer[] }>(`/api/admin/customers?${new URLSearchParams({ q: search })}`)
  const found = request.data?.customers ?? []
  const customers = found.filter(filter.test)

  const filterLink = (id: string) => {
    const next = new URLSearchParams(id && { show: id })
    if (search) next.set('q', search)
    return `/admin/customers?${next}`
  }

  return (
    <AdminLayout request={request}>
      <h1>Customers</h1>

      <section className="panel booking-table">
        <div className="table-bar">
          <nav className="tabs" aria-label="Filter customers">
            {filters.map(({ id, label, test }) => (
              <Link key={label} to={filterLink(id)} aria-current={id === filter.id ? 'page' : undefined}>
                {label} <span>{found.filter(test).length}</span>
              </Link>
            ))}
          </nav>
          <SearchBox label="Search customers" placeholder="Search name or mobile" />
        </div>
        {customers.length ? (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Orders</th>
                <th>Total</th>
                <th>Next or last</th>
                <th>Type</th>
                <th>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id}>
                  <td data-label="Name">
                    <span className="person">
                      <span className="initials" aria-hidden="true">
                        {initials(customer.name)}
                      </span>
                      <strong>{customer.name}</strong>
                    </span>
                  </td>
                  <td data-label="Mobile">{customer.phone}</td>
                  <td data-label="Orders">{customer.bookings + customer.orders}</td>
                  <td data-label="Total">
                    <strong>{formatMoney(customer.total_cents)}</strong>
                  </td>
                  <td data-label="Next or last">
                    {customer.last_day ? formatEventDate(customer.last_day) : '-'}
                  </td>
                  <td data-label="Type">{typeOf(customer)}</td>
                  <td>
                    <div className="contact-buttons">
                      <a href={`tel:${customer.phone.replaceAll(' ', '')}`} className="btn btn-plain btn-icon">
                        <ActionLabel action="Call" of={customer.name} />
                      </a>
                      {customer.email && (
                        <a href={`mailto:${customer.email}`} className="btn btn-plain btn-icon">
                          <ActionLabel action="Email" of={customer.name} />
                        </a>
                      )}
                      <Link
                        to={`/admin/bookings?${new URLSearchParams({ q: customer.name })}`}
                        className="btn btn-plain btn-icon"
                      >
                        <ActionLabel action="Bookings" of={customer.name} />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="table-empty muted" role="status">
            {search || filter.id ? 'No customers match. Try another filter or search.' : 'No customers yet.'}
          </p>
        )}
      </section>
      <p className="muted">Orders and totals count booked events and paid drop orders only.</p>
    </AdminLayout>
  )
}

export default Customers
