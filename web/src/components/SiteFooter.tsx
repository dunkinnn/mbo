import { contacts } from '../lib/contact.ts'

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-row">
        <span className="display">Made by Ojeh</span>
        <span>100% Halal · Cranbourne, South East Melbourne</span>
        <span className="site-footer-links">
          {contacts.map((contact) => (
            <a key={contact.label} href={contact.href}>
              {contact.footerText}
            </a>
          ))}
        </span>
      </div>
    </footer>
  )
}

export default SiteFooter
