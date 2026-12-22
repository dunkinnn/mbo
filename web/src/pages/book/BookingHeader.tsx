import { Link } from 'react-router'
import logo from '../../assets/logo.jpg'
import Icon from '../../components/Icon.tsx'
import { contacts } from '../../lib/contact.ts'

const instagram = contacts.find((contact) => contact.label === 'Instagram')!

function BookingHeader({ title, note }: { title: string; note?: string }) {
  return (
    <header className="book-header">
      <Link to="/" className="brand" aria-label="Made by Ojeh home">
        <img src={logo} alt="" width="60" height="60" />
        <span className="display">Made by Ojeh</span>
      </Link>
      <div className="book-header-title">
        <strong>{title}</strong>
        {note && <span>{note}</span>}
      </div>
      <span className="book-header-help">
        Questions? Message <a href={instagram.href}>{instagram.text}</a>
      </span>
      <Link to="/" className="book-exit">
        <Icon name="close" size={18} strokeWidth={2.5} />
        <span>Exit booking</span>
      </Link>
    </header>
  )
}

export default BookingHeader
