import { Link } from 'react-router'
import logo from '../../assets/logo.jpg'
import Icon from '../Icon.tsx'
import { contacts } from '../../lib/contact.ts'

const instagram = contacts.find((contact) => contact.label === 'Instagram')!

// The weekly drop shows its own tag and links to catering instead.
type Props = { title: string; note?: string; drop?: boolean }

function CheckoutHeader({ title, note, drop }: Props) {
  return (
    <header className={drop ? 'book-header drop-header' : 'book-header'}>
      <Link to="/" className="brand" aria-label="Made by Ojeh home">
        <img src={logo} alt="" width="60" height="60" />
        <span className="display">Made by Ojeh</span>
      </Link>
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
