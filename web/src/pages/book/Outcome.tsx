import type { ReactNode } from 'react'
import { Link } from 'react-router'
import Icon from '../../components/Icon.tsx'
import type { IconName } from '../../components/icon-paths.ts'
import BookingHeader from './BookingHeader.tsx'

type Props = {
  icon?: IconName
  title: string
  children: ReactNode
  rows: [label: string, value: string][]
  status: string
}

function Outcome({ icon = 'clock', title, children, rows, status }: Props) {
  return (
    <div className="book">
      <BookingHeader title="Your booking" />
      <main className="outcome">
        <span className="outcome-icon">
          <Icon name={icon} size={48} strokeWidth={2.5} />
        </span>
        <h1 className="display">{title}</h1>
        <p>{children}</p>
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
          <div>
            <dt>Status</dt>
            <dd className="outcome-status">{status}</dd>
          </div>
        </dl>
        <div className="outcome-links">
          <Link to="/" className="button button-ink">
            Back to home
          </Link>
          <Link to="/book/1" className="button button-outline">
            Book another event
          </Link>
        </div>
      </main>
    </div>
  )
}

export default Outcome
