type Settings = {
  payid: string
  payid_name: string
  deposit_percent: number | null
  lead_time_days: number | null
  pickup_address: string | null
  reply_hours: number | null
}

type Customer = {
  name: string
  phone: string
  email?: string | null
  instagram?: string | null
  suburb?: string | null
}

export const getSettings = async (db: D1Database) => {
  const settings = await db
    .prepare(`SELECT payid, payid_name, deposit_percent, lead_time_days, pickup_address, reply_hours
       FROM settings WHERE id = 1`)
    .first<Settings>()
  if (!settings) throw new Error('The settings row is missing')
  return settings
}

// Saves an alert as already read when the owner switched that kind off.
export const readWhenOff = (kind: 'requests' | 'payments' | 'orders') =>
  `(SELECT CASE alert_${kind} WHEN 0 THEN CURRENT_TIMESTAMP END FROM settings WHERE id = 1)`

export const createRef = async (db: D1Database) => {
  const next = await db.prepare('INSERT INTO refs DEFAULT VALUES RETURNING id').first<{ id: number }>()
  return `MBO-${next!.id}`
}

// Keeps saved details when a returning customer leaves an optional field empty.
export const saveCustomer = (db: D1Database, customer: Customer) =>
  db
    .prepare(
      `INSERT INTO customers (name, phone, email, instagram, suburb) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (phone) DO UPDATE SET name = excluded.name, email = COALESCE(excluded.email, email),
         instagram = COALESCE(excluded.instagram, instagram), suburb = COALESCE(excluded.suburb, suburb)`,
    )
    .bind(
      customer.name,
      customer.phone,
      customer.email ?? null,
      customer.instagram ?? null,
      customer.suburb ?? null,
    )
