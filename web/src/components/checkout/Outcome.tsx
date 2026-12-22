import type { ReactNode } from 'react'
import { Link } from 'react-router'
import Icon from '../Icon.tsx'
import type { IconName } from '../icon-paths.ts'
import CheckoutHeader from './CheckoutHeader.tsx'
import StepTitle from './StepTitle.tsx'
import './checkout.css'

type Props = {
  icon?: IconName
  title: string
  children: ReactNode
  // Empty rows are left out.
  rows: [label: string, value: string | null | false][]
  status: string
  drop?: boolean
}

function Outcome({ icon = 'clock', title, children, rows, status, drop }: Props) {
  return (
    <div className="book">
      <CheckoutHeader title={drop ? 'Your order' : 'Your booking'} drop={drop} />
      <main className="outcome">
        <span className="outcome-icon">
          <Icon name={icon} size={48} strokeWidth={2.5} />
        </span>
        <StepTitle text={title} />
        <p>{children}</p>
        <dl>
          {rows.map(
            ([label, value]) =>
              value && (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ),
          )}
          <div>
            <dt>Status</dt>
            <dd className="outcome-status">{status}</dd>
          </div>
        </dl>
        <div className="outcome-links">
          <Link to="/" className="button button-ink">
            Back to home
          </Link>
          <Link to={drop ? '/drop/1' : '/book/1'} className="button button-outline">
            {drop ? 'New order' : 'Book another event'}
          </Link>
        </div>
      </main>
    </div>
  )
}

export default Outcome
