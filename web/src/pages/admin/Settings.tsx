import { useState, type FormEvent } from 'react'
import { limits } from '../../../../shared/booking.ts'
import { MIN_PASSWORD } from '../../../../shared/owner.ts'
import { useApi } from '../../lib/api.ts'
import AdminLayout from './AdminLayout.tsx'
import { useAction } from './use-action.ts'

type SavedSettings = {
  payid: string
  payid_name: string
  pickup_address: string | null
  delivery_info: string | null
  reply_hours: number | null
  email: string
}

function Settings() {
  const request = useApi<SavedSettings>('/api/admin/settings')

  return (
    <AdminLayout request={request}>
      <div>
        <h1>Settings</h1>
        <p className="muted">Payments, what customers see, and your sign in.</p>
      </div>
      {request.data && (
        <div className="settings">
          <SiteForm saved={request.data} />
          <PasswordForm email={request.data.email} />
        </div>
      )}
    </AdminLayout>
  )
}

function SiteForm({ saved }: { saved: SavedSettings }) {
  const [form, setForm] = useState({
    payid: saved.payid,
    payid_name: saved.payid_name,
    pickup_address: saved.pickup_address ?? '',
    delivery_info: saved.delivery_info ?? '',
    reply_hours: saved.reply_hours ? String(saved.reply_hours) : '',
  })
  const [done, setDone] = useState(false)
  const { busy, error, send } = useAction()

  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [name]: e.target.value })
      setDone(false)
    },
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const hours = form.reply_hours.trim()
    setDone(Boolean(await send('/settings', { ...form, reply_hours: hours ? Number(hours) : null })))
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Payments</h2>
      <label className="fld">
        PayID
        <input required maxLength={limits.payid} {...field('payid')} />
      </label>
      <label className="fld">
        Name shown on PayID
        <input required maxLength={limits.payid_name} {...field('payid_name')} />
      </label>
      <p className="hint">
        Customers send money to this PayID, so check it twice. They add their MBO number, so you can match
        each payment.
      </p>
      <h2>What customers see</h2>
      <label className="fld">
        Pickup address (only shown after they are booked or paid)
        <input maxLength={limits.pickup_address} {...field('pickup_address')} />
      </label>
      <label className="fld">
        Delivery area and fee
        <input maxLength={limits.delivery_info} {...field('delivery_info')} />
      </label>
      <label className="fld">
        You reply within (hours)
        <input type="number" min="1" max="168" {...field('reply_hours')} />
      </label>
      <div aria-live="polite">
        {error && <p className="admin-error">{error}</p>}
        {done && <p className="admin-saved">Saved. The website is updated.</p>}
      </div>
      <div className="actions">
        <button type="submit" className="btn btn-main" disabled={busy}>
          {busy ? 'Saving...' : 'Save settings'}
        </button>
      </div>
    </form>
  )
}

function PasswordForm({ email }: { email: string }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [done, setDone] = useState(false)
  const { busy, error, send } = useAction()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setDone(false)
    if (!(await send('/settings/password', { current, next }))) return
    setDone(true)
    setCurrent('')
    setNext('')
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>Change password</h2>
      <p className="muted">Signed in as {email}</p>
      {/* Lets password managers save the new password under the right email. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <label className="fld">
        Current password
        <input
          type="password"
          autoComplete="current-password"
          required
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
        />
      </label>
      <label className="fld">
        New password (at least {MIN_PASSWORD} characters)
        <input
          type="password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          value={next}
          onChange={(e) => setNext(e.target.value)}
        />
      </label>
      <div aria-live="polite">
        {error && <p className="admin-error">{error}</p>}
        {done && <p className="admin-saved">Password changed. Other devices are signed out.</p>}
      </div>
      <div className="actions">
        <button type="submit" className="btn btn-plain" disabled={busy}>
          {busy ? 'Saving...' : 'Change password'}
        </button>
      </div>
    </form>
  )
}

export default Settings
