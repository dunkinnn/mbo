import { Link } from 'react-router'
import { useSite } from '../lib/site.ts'

function Brand({ onClick }: { onClick?: () => void }) {
  const { name, logo } = useSite()

  return (
    <Link to="/" className="brand" aria-label={`${name} home`} onClick={onClick}>
      <img src={logo} alt="" width="60" height="60" />
      <span className="display">{name}</span>
    </Link>
  )
}

export default Brand
