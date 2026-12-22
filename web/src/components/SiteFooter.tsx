import { Link } from 'react-router'
import logo from '../assets/logo.jpg'
import { contacts } from '../lib/contact.ts'
import { sectionLinks } from '../lib/nav.ts'
import Icon from './Icon.tsx'

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-main">
        <div className="site-footer-about">
          <Link
            to="/"
            className="brand"
            aria-label="Made by Ojeh home"
            onClick={() => window.scrollTo(0, 0)}
          >
            <img src={logo} alt="" width="60" height="60" />
            <span className="display">Made by Ojeh</span>
          </Link>
          <p>Halal catering and weekly food drops, made in Cranbourne for South East Melbourne.</p>
        </div>
        <nav aria-label="Footer">
          <h2>Explore</h2>
          <ul>
            <li>
              <Link to="/book/1">Catering</Link>
            </li>
            {sectionLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.text}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2>Order</h2>
          <ul>
            <li>
              <Link to="/book/1">Plan my event</Link>
            </li>
            <li>
              <Link to="/drop/1">This week's drop</Link>
            </li>
          </ul>
        </div>
        <div className="site-footer-contact">
          <h2>Contact</h2>
          <ul>
            {contacts.map((contact) => (
              <li key={contact.label}>
                <a href={contact.href} aria-label={`${contact.label}: ${contact.text}`}>
                  <Icon name={contact.icon} size={20} />
                  {contact.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container">
        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} Made by Ojeh</span>
          <span>100% halal, every dish</span>
        </div>
      </div>
    </footer>
  )
}

export default SiteFooter
