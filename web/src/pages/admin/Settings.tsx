import { useState, type FormEvent, type ReactNode } from 'react'
import { limits } from '../../../../shared/booking.ts'
import { alertKinds, MIN_PASSWORD } from '../../../../shared/owner.ts'
import { useApi } from '../../lib/api.ts'
import { useSite } from '../../lib/site.ts'
import AdminLayout from './AdminLayout.tsx'
import PageTitle from './PageTitle.tsx'
import PhotoPicker from './PhotoPicker.tsx'
import SaveMessage from './SaveMessage.tsx'
import { buttonRow, card } from './styles.ts'
import { useAction } from './use-action.ts'

type AlertKind = (typeof alertKinds)[number]['id']

type SavedSettings = Record<AlertKind, 0 | 1> & {
  business_name: string
  instagram: string
  logo_url: string | null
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
      <PageTitle title="Settings" note="Business details, payments and alerts." />
      {request.data && (
        <>
          <SiteForm saved={request.data} />
          <PasswordForm email={request.data.email} />
        </>
      )}
    </AdminLayout>
  )
}

function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section className={`${card} grid gap-x-12 gap-y-5 p-5 desk:grid-cols-[280px_minmax(0,1fr)] desk:p-6`}>
      <div>
        <h2>{title}</h2>
        <p className="mt-1 text-sm text-muted">{note}</p>
      </div>
      <div className="grid items-end gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

function SiteForm({ saved }: { saved: SavedSettings }) {
  const site = useSite()
  const [logo, setLogo] = useState(saved.logo_url)
  const [alerts, setAlerts] = useState<Record<AlertKind, boolean>>({
    alert_requests: Boolean(saved.alert_requests),
    alert_payments: Boolean(saved.alert_payments),
    alert_orders: Boolean(saved.alert_orders),
  })
  const [form, setForm] = useState({
    business_name: saved.business_name,
    instagram: saved.instagram,
    payid: saved.payid,
    payid_name: saved.payid_name,
    pickup_address: saved.pickup_address ?? '',
    delivery_info: saved.delivery_info ?? '',
    reply_hours: saved.reply_hours ? String(saved.reply_hours) : '',
  })
  const [done, setDone] = useState(false)
  const { busy, error, send } = useAction(site.reload)

  const hours = form.reply_hours.trim()
  const body = { ...form, ...alerts, logo_url: logo, reply_hours: hours ? Number(hours) : null }
  const [before, setBefore] = useState(() => JSON.stringify(body))
  const dirty = JSON.stringify(body) !== before
  const message = done ? 'Saved. The website is updated.' : ''

  const field = (name: keyof typeof form) => ({
    value: form[name],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [name]: e.target.value })
      setDone(false)
    },
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!(await send('/settings', body))) return
    setBefore(JSON.stringify(body))
    setDone(true)
  }

  return (
    <form className={`${card} grid gap-4 p-3 sm:p-5 [&>section]:shadow-none`} onSubmit={submit}>
      <Section title="Business" note="Your logo, name and Instagram on the website.">
        <div className="sm:col-span-2">
          <PhotoPicker
            round
            photo={logo ?? site.logo}
            name="logo"
            onChange={(url) => {
              setLogo(url)
              setDone(false)
            }}
          />
        </div>
        <label className="fld">
          Business name
          <input required maxLength={limits.business_name} {...field('business_name')} />
        </label>
        <label className="fld">
          Instagram
          <input required maxLength={limits.instagram} autoCapitalize="none" {...field('instagram')} />
        </label>
      </Section>
      <Section
        title="Payments"
        note="Customers send money to this PayID, so check it twice. They add their MBO number, so you can match each payment."
      >
        <label className="fld">
          PayID
          <input required maxLength={limits.payid} {...field('payid')} />
        </label>
        <label className="fld">
          Name shown on PayID
          <input required maxLength={limits.payid_name} {...field('payid_name')} />
        </label>
      </Section>
      <Section title="Pickup, delivery and replies" note="Customers see these on the website and in their booking.">
        <label className="fld sm:col-span-2">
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
      </Section>
      <Section title="Alerts" note="When one is off, it still shows in Notifications, but it is not marked as new.">
        <fieldset className="sm:col-span-2">
          <legend className="visually-hidden">Tell me when</legend>
          {alertKinds.map(({ id, label }) => (
            <label
              key={id}
              className="flex min-h-13 cursor-pointer items-center justify-between gap-4 border-t border-line font-medium first-of-type:border-t-0"
            >
              {label}
              <input
                type="checkbox"
                role="switch"
                className="switch"
                checked={alerts[id]}
                onChange={(e) => {
                  setAlerts({ ...alerts, [id]: e.target.checked })
                  setDone(false)
                }}
              />
            </label>
          ))}
        </fieldset>
      </Section>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <SaveMessage error={error} saved={message} dirty={dirty} className="flex-[1_1_200px]" />
        <button type="submit" className="btn btn-main" disabled={busy}>
          {busy ? 'Saving...' : 'Save settings'}
        </button>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {error || message}
      </p>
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
    <form onSubmit={submit}>
      <Section title="Change password" note={`Signed in as ${email}`}>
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
        <div aria-live="polite" className="empty:hidden sm:col-span-2">
          {error && <p className="admin-error">{error}</p>}
          {done && <p className="admin-saved">Password changed. Other devices are signed out.</p>}
        </div>
        <div className={`${buttonRow} sm:col-span-2`}>
          <button type="submit" className="btn btn-plain" disabled={busy}>
            {busy ? 'Saving...' : 'Change password'}
          </button>
        </div>
      </Section>
    </form>
  )
}

export default Settings
