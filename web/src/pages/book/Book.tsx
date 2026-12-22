import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { cleanPhone, earliestEventDate, isEmail } from '../../../../shared/booking.ts'
import CheckoutHeader from '../../components/checkout/CheckoutHeader.tsx'
import StepTitle from '../../components/checkout/StepTitle.tsx'
import GuestPicker from '../../components/GuestPicker.tsx'
import { postApi, useApi, type Dish, type Menu } from '../../lib/api.ts'
import { clearDraft, loadDraft, saveDraft, type Draft } from '../../lib/booking-draft.ts'
import { formatEventDate, formatMoney } from '../../lib/format.ts'
import { useSite } from '../../lib/site.ts'
import { tierFor } from '../../lib/tiers.ts'
import BookingLayout from './BookingLayout.tsx'
import BookingSummary from './BookingSummary.tsx'
import DetailsStep from './DetailsStep.tsx'
import EventStep from './EventStep.tsx'
import MenuStep from './MenuStep.tsx'
import type { SentBooking } from './RequestSent.tsx'
import ReviewStep from './ReviewStep.tsx'
import { methodText } from './labels.ts'

const headings = [
  'How many guests?',
  'Mains & sides',
  'Your event',
  'Your details',
  'Check your booking',
]

const count = (dishes: Dish[], word: string) =>
  `${dishes.length} ${word}${dishes.length === 1 ? '' : 's'}`

function BookingForm({ menu }: { menu: Menu }) {
  const step = Number(useParams().step)
  const navigate = useNavigate()
  const [draft, setDraft] = useState(loadDraft)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const { tiers, dishes, deposit_percent: percent } = menu
  const tier = tierFor(tiers, draft.guests)
  const total = draft.guests * tier.price_per_head_cents
  const earliest = earliestEventDate(menu.lead_time_days)

  // Drops the last picks when a lower guest count allows fewer dishes.
  const pick = (ids: number[], max: number) =>
    ids.flatMap((id) => dishes.find((dish) => dish.id === id) ?? []).slice(0, max)
  const mains = pick(draft.mains, tier.mains_allowed)
  const sides = pick(draft.sides, tier.sides_allowed)

  const change = (changes: Partial<Draft>) => {
    const next = { ...draft, ...changes }
    setDraft(next)
    saveDraft(next)
    setError('')
  }

  const ready = [
    true,
    mains.length > 0 && sides.length > 0,
    draft.event_date >= earliest &&
      draft.serve_time !== '' &&
      (draft.method === 'pickup' || draft.address.trim() !== ''),
    draft.name.trim() !== '' && cleanPhone(draft.phone) !== null && isEmail(draft.email.trim()),
    true,
  ]

  // Sends people back to the first unfinished step when they jump ahead.
  const furthest = ready.includes(false) ? ready.indexOf(false) + 1 : headings.length
  if (!headings[step - 1]) return <Navigate to="/book/1" replace />
  if (step > furthest) return <Navigate to={`/book/${furthest}`} replace />

  const send = async () => {
    setBusy(true)
    setError('')
    try {
      const { ref, total_cents } = await postApi<{ ref: string; total_cents: number }>(
        '/api/bookings',
        { ...draft, mains: mains.map((dish) => dish.id), sides: sides.map((dish) => dish.id) },
      )
      clearDraft()
      const sent: SentBooking = {
        ref,
        name: draft.name.trim(),
        event: `${draft.occasion} · ${draft.guests} guests · ${formatEventDate(draft.event_date)}`,
        total: formatMoney(total_cents),
        replyHours: menu.reply_hours,
      }
      navigate('/book/sent', { state: sent, replace: true })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <BookingLayout
      key={step}
      step={step}
      heading={headings[step - 1]}
      barLabel="Estimated total"
      barAmount={formatMoney(total)}
      cta={step === headings.length ? 'Send request' : 'Continue'}
      invalid={!ready[step - 1]}
      error={error}
      busy={busy}
      onNext={() => (step === headings.length ? send() : navigate(`/book/${step + 1}`))}
      summary={
        <BookingSummary
          rows={[
            ['Guests', `${draft.guests} × ${formatMoney(tier.price_per_head_cents)}`],
            ['Menu', `${count(mains, 'main')} · ${count(sides, 'side')}`],
            ['Occasion', draft.occasion],
            ['Date', draft.event_date ? formatEventDate(draft.event_date) : 'Not set'],
            ['Pickup or delivery', methodText[draft.method].label],
          ]}
          totalLabel="Estimated total"
          total={formatMoney(total)}
          deposit={
            percent === null
              ? ['Deposit to lock in', 'Sent by email']
              : [`Deposit to lock in ${percent}%`, formatMoney(Math.round((total * percent) / 100))]
          }
        />
      }
    >
      {(showErrors) => (
        <>
          {step === 1 && (
            <>
              <GuestPicker
                tiers={tiers}
                guests={draft.guests}
                onChange={(guests) => change({ guests })}
              />
              <p className="book-hint">
                Next you pick your mains and sides. The bigger the event, the less you pay per head
                and the more you can choose.
              </p>
            </>
          )}
          {step === 2 && (
            <MenuStep
              tier={tier}
              guests={draft.guests}
              dishes={dishes}
              mains={mains}
              sides={sides}
              showError={showErrors && !ready[1]}
              onChange={change}
            />
          )}
          {step === 3 && (
            <EventStep
              draft={draft}
              earliest={earliest}
              deliveryInfo={menu.delivery_info}
              showErrors={showErrors}
              onChange={change}
            />
          )}
          {step === 4 && <DetailsStep draft={draft} showErrors={showErrors} onChange={change} />}
          {step === 5 && (
            <ReviewStep
              draft={draft}
              tier={tier}
              mains={mains}
              sides={sides}
              depositText={percent === null ? 'a deposit' : `a ${percent}% deposit`}
              replyHours={menu.reply_hours}
            />
          )}
        </>
      )}
    </BookingLayout>
  )
}

function Book() {
  const { data, failed } = useApi<Menu>('/api/menu')
  const [email] = useSite().contacts
  const has = (kind: Dish['kind']) => data?.dishes.some((dish) => dish.kind === kind)
  const noDishes = data && !(has('main') && has('side'))
  if (data?.tiers.length && !noDishes) return <BookingForm menu={data} />

  return (
    <div className="book">
      <CheckoutHeader title="Book catering" />
      <main className="outcome">
        {noDishes ? (
          <>
            <StepTitle text="Menu coming soon" />
            <p>
              Our catering menu is not online yet. Email <a href={email.href}>{email.text}</a> to plan your event.
            </p>
            <Link to="/" className="button button-ink">
              Back to home
            </Link>
          </>
        ) : (
          <p role="status">
            {failed || data ? 'We could not load the menu. Please try again soon.' : 'Loading the menu...'}
          </p>
        )}
      </main>
    </div>
  )
}

export default Book
