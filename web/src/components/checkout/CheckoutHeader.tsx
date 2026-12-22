import { Link } from 'react-router'
import { useSite } from '../../lib/site.ts'
import Brand from '../Brand.tsx'
import Icon from '../Icon.tsx'

// The weekly drop shows its own tag and links to catering instead.
type Props = { title: string; note?: string; drop?: boolean }

function CheckoutHeader({ title, note, drop }: Props) {
  const instagram = useSite().contacts.find((contact) => contact.label === 'Instagram')!

  return (
    <header className={drop ? 'book-header drop-header' : 'book-header'}>
      <Brand />
      <div className="book-header-title">
        <strong>{title}</strong>
        {note && <span>{note}</span>}
      </div>
      {drop && (
        <span className="drop-tag">
          Limited<span> weekly drop</span>
        </span>
      )}
      <span className="book-header-help">
        {drop ? (
          <>
            Feeding 20 or more? <Link to="/book/1">Book catering</Link>
          </>
        ) : (
          <>
            Questions? Message <a href={instagram.href}>{instagram.text}</a>
          </>
        )}
      </span>
      <Link to="/" className="book-exit">
        <Icon name="close" size={18} strokeWidth={2.5} />
        <span>{note && !drop ? 'Exit booking' : 'Exit'}</span>
      </Link>
    </header>
  )
}

export default CheckoutHeader
