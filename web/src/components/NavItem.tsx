import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Props = { href: string; onClick?: () => void; children: ReactNode }

// Links to a section of the homepage or to another page.
function NavItem({ href, ...rest }: Props) {
  return href.startsWith('#') ? <a href={href} {...rest} /> : <Link to={href} {...rest} />
}

export default NavItem
