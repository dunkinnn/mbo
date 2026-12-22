import { useState } from 'react'
import { Link } from 'react-router'
import logo from '../assets/logo.jpg'
import Icon from './Icon.tsx'

const links = [
  { href: '#catering', text: 'Catering' },
  { href: '#how', text: 'How it works' },
  { href: '#drop', text: 'Weekly drop' },
  { href: '#faq', text: 'FAQ' },
]

function SiteHeader() {
  const [open, setOpen] = useState(false)

  return (
    <header className="site-header">
      <div className="site-header-bar">
        <Link to="/" className="brand" aria-label="Made by Ojeh home">
          <img src={logo} alt="" width="60" height="60" />
          <span className="display">Made by Ojeh</span>
        </Link>
        <button
          type="button"
          className="menu-toggle"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? 'close' : 'menu'} size={22} strokeWidth={2.5} />
        </button>
        <nav id="main-nav" aria-label="Main" className={open ? 'site-nav open' : 'site-nav'}>
          <div className="site-nav-links">
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
                {link.text}
                <Icon name="arrow" size={18} />
              </a>
            ))}
          </div>
          <Link to="/book/1" className="button button-blue">
            Plan my event
            <Icon name="arrow" size={18} strokeWidth={2.5} />
          </Link>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader
