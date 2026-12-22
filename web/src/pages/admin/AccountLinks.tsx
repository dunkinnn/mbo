import { NavLink } from 'react-router'
import Icon from '../../components/Icon.tsx'

type Props = { busy: boolean; onOpen: () => void; onLogOut: () => void }

// Shows in the three dots menu on wide screens, and in the main menu on phones.
function AccountLinks({ busy, onOpen, onLogOut }: Props) {
  return (
    <>
      <li>
        <NavLink to="/admin/settings" onClick={onOpen}>
          <Icon name="settings" size={18} />
          Settings
        </NavLink>
      </li>
      <li>
        <button type="button" className="log-out" disabled={busy} onClick={onLogOut}>
          <Icon name="logout" size={18} />
          Log out
        </button>
      </li>
    </>
  )
}

export default AccountLinks
