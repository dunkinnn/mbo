import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router'
import Icon from '../../components/Icon.tsx'

type Props = { busy: boolean; onLogOut: () => void }

function AccountMenu({ busy, onLogOut }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  // Closes on a click outside, or when the keyboard moves outside.
  useEffect(() => {
    if (!open) return
    const close = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', close)
    document.addEventListener('focusin', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('focusin', close)
    }
  }, [open])

  return (
    <div
      ref={box}
      className="account"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return
        setOpen(false)
        button.current?.focus()
      }}
    >
      <div className="person">
        <span className="initials" aria-hidden="true">
          MB
        </span>
        <span>
          <strong>MBO owner</strong>
          <small>Admin</small>
        </span>
      </div>
      <button
        ref={button}
        type="button"
        className="account-dots"
        aria-label="Account menu"
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
      >
        <Icon name="dots" strokeWidth={3} />
      </button>
      <ul id="account-menu" className="account-menu" hidden={!open}>
        <li>
          <NavLink to="/admin/settings" onClick={() => setOpen(false)}>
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
      </ul>
    </div>
  )
}

export default AccountMenu
