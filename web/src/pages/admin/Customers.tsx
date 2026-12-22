import { Link, useSearchParams } from 'react-router'
import { useApi } from '../../lib/api.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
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

const initials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()

function Customers() {
  const search = useSearchParams()[0].get('q') ?? ''
  const request = useApi<{ customers: Customer[] }>(`/api/admin/customers?${new URLSearchParams({ q: search })}`)
  const customers = request.data?.customers ?? []
  const repeat = customers.filter(({ bookings, orders }) => bookings + orders > 1).length

  return (
    <AdminLayout request={request}>
      <div className="admin-title">
        <div>
          <h1>Customers</h1>
          <p className="muted" role="status">
            {customers.length} shown · {repeat} ordered more than once
          </p>
        </div>
        <SearchBox label="Search customers" placeholder="Search name or mobile" />
      </div>

      {customers.length ? (
        <section className="panel booking-table">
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
                  <span className="visually-hidden">Action</span>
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
                      <a href={`tel:${customer.phone.replaceAll(' ', '')}`} className="btn btn-plain">
                        Call<span className="visually-hidden"> {customer.name}</span>
                      </a>
                      {customer.email && (
                        <a href={`mailto:${customer.email}`} className="btn btn-plain">
                          Email<span className="visually-hidden"> {customer.name}</span>
                        </a>
                      )}
                      <Link
                        to={`/admin/bookings?${new URLSearchParams({ q: customer.name })}`}
                        className="btn btn-plain"
                      >
                        Bookings<span className="visually-hidden"> of {customer.name}</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <p className="panel" role="status">
          {search ? 'No customers match. Try another name or number.' : 'No customers yet.'}
        </p>
      )}
      <p className="muted">Orders and totals count booked events and paid drop orders only.</p>
    </AdminLayout>
  )
}

export default Customers
