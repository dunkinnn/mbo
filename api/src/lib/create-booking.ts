import {
  MAX_GUESTS,
  cleanPhone,
  earliestEventDate,
  isEmail,
  methods,
  occasions,
  type Method,
  type Occasion,
} from '../../../shared/booking.ts'
import { isRealDate, melbourneDate } from '../../../shared/melbourne.ts'
import { isIdList, isObject, readText } from './input.ts'
import { createRef, getSettings, readWhenOff, saveCustomer } from './records.ts'

type Tier = { id: number; price_per_head_cents: number; mains_allowed: number; sides_allowed: number }

type Dish = { id: number; kind: 'main' | 'side'; name: string }

// Returns the checked booking, or the message to show when something is wrong.
const parseBooking = (body: unknown) => {
  if (!isObject(body)) return 'The booking could not be read.'

  const { guests, occasion, event_date, serve_time, method, mains, sides } = body
  if (typeof guests !== 'number' || !Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS)
    return `Choose up to ${MAX_GUESTS} guests.`
  if (!isIdList(mains) || !isIdList(sides) || !mains.length || !sides.length)
    return 'Pick at least 1 main and 1 side.'
  if (!occasions.includes(occasion as Occasion)) return 'Choose an occasion.'
  if (!isRealDate(event_date)) return 'Choose the date of your event.'
  if (typeof serve_time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(serve_time))
    return 'Choose a serving time.'
  if (!methods.includes(method as Method)) return 'Choose pickup or delivery.'

  const name = readText(body, 'name')
  const phone = cleanPhone(readText(body, 'phone') ?? '')
  const email = readText(body, 'email')
  const instagram = readText(body, 'instagram')
  const suburb = readText(body, 'suburb')
  const address = readText(body, 'address')
  const dietaryNotes = readText(body, 'dietary_notes')
  if (!name) return 'Enter your name.'
  if (!phone) return 'Enter an Australian mobile number.'
  if (!email || !isEmail(email)) return 'Enter an email like name@example.com.'
  if (method === 'delivery' && !address) return 'Enter the delivery address.'
  if (instagram === null || suburb === null || address === null || dietaryNotes === null)
    return 'One of your answers is too long.'

  return {
    guests,
    mains,
    sides,
    occasion: occasion as Occasion,
    eventDate: event_date,
    serveTime: serve_time,
    method: method as Method,
    name,
    phone,
    email,
    instagram: instagram.replace(/^@/, '') || null,
    suburb: suburb || null,
    address: method === 'delivery' ? address : null,
    dietaryNotes: dietaryNotes || null,
  }
}

// The owner can book any later day and extra dishes, for example after a phone call.
export const createBooking = async (db: D1Database, body: unknown, actor: 'customer' | 'owner') => {
  const input = parseBooking(body)
  if (typeof input === 'string') return { error: input }

  const isOwner = actor === 'owner'
  const [settings, tier, dishes] = await Promise.all([
    getSettings(db),
    db
      .prepare(
        `SELECT id, price_per_head_cents, mains_allowed, sides_allowed FROM catering_tiers
         WHERE active = 1 AND min_guests <= ? ORDER BY min_guests DESC LIMIT 1`,
      )
      .bind(input.guests)
      .first<Tier>(),
    db.prepare('SELECT id, kind, name FROM catering_dishes WHERE active = 1').all<Dish>(),
  ])

  if (!tier) return { error: 'That guest count is too small for catering.' }
  const earliest = isOwner ? melbourneDate(Date.now()) : earliestEventDate(settings.lead_time_days)
  if (input.eventDate < earliest)
    return { error: 'That date is too soon. Choose a later one.' }
  if (!isOwner && (input.mains.length > tier.mains_allowed || input.sides.length > tier.sides_allowed))
    return { error: 'You picked too many dishes for that guest count.' }

  const picked = dishes.results.filter((dish) =>
    (dish.kind === 'main' ? input.mains : input.sides).includes(dish.id),
  )
  if (picked.length !== input.mains.length + input.sides.length)
    return { error: 'One of your dishes is no longer available. Pick another one.' }

  const total = input.guests * tier.price_per_head_cents
  const deposit = Math.round((total * (settings.deposit_percent ?? 0)) / 100)

  const ref = await createRef(db)

  await db.batch([
    saveCustomer(db, input),
    db
      .prepare(
        `INSERT INTO bookings (ref, customer_id, guests, occasion, event_date, serve_time, method, address,
           dietary_notes, tier_id, price_per_head_cents, total_cents, deposit_cents)
         VALUES (?, (SELECT id FROM customers WHERE phone = ?), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        ref,
        input.phone,
        input.guests,
        input.occasion,
        input.eventDate,
        input.serveTime,
        input.method,
        input.address,
        input.dietaryNotes,
        tier.id,
        tier.price_per_head_cents,
        total,
        deposit,
      ),
    ...picked.map((dish) =>
      db
        .prepare(
          `INSERT INTO booking_dishes (booking_id, dish_id, dish_name)
           VALUES ((SELECT id FROM bookings WHERE ref = ?), ?, ?)`,
        )
        .bind(ref, dish.id, dish.name),
    ),
    db
      .prepare(
        `INSERT INTO status_history (entity, entity_id, to_status, actor)
         VALUES ('booking', (SELECT id FROM bookings WHERE ref = ?), 'requested', ?)`,
      )
      .bind(ref, actor),
    db
      .prepare(
        `INSERT INTO notifications (booking_id, kind, body, read_at)
         VALUES ((SELECT id FROM bookings WHERE ref = ?), 'booking_requested', ?,
           ${isOwner ? 'CURRENT_TIMESTAMP' : readWhenOff('requests')})`,
      )
      .bind(ref, `${ref}: ${isOwner ? 'you added this booking' : 'new request'}, ${input.guests} guests`),
  ])

  return { ref, total_cents: total, deposit_cents: deposit }
}
