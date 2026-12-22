import { useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon.tsx'
import AccountLinks from './AccountLinks.tsx'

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
        <AccountLinks busy={busy} onOpen={() => setOpen(false)} onLogOut={onLogOut} />
      </ul>
    </div>
  )
}

export default AccountMenu
