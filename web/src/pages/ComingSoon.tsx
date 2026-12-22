import { Link } from 'react-router'
import { contacts } from '../lib/contact.ts'

function ComingSoon({ title }: { title: string }) {
  const [email] = contacts

  return (
    <main className="coming-soon">
      <h1 className="display">{title}</h1>
      <p>
        Coming soon. Until then, email <a href={email.href}>{email.text}</a>.
      </p>
      <Link to="/" className="button button-ink">
        Back to home
      </Link>
    </main>
  )
}

export default ComingSoon
