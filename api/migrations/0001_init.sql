-- Gives bookings and orders one shared number for refs such as MBO-1042.
CREATE TABLE refs (
  id INTEGER PRIMARY KEY AUTOINCREMENT
);

CREATE TABLE owner_users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  business_name TEXT NOT NULL,
  payid TEXT NOT NULL,
  payid_name TEXT NOT NULL,
  deposit_percent INTEGER CHECK (deposit_percent BETWEEN 1 AND 100),
  lead_time_days INTEGER CHECK (lead_time_days >= 0),
  alert_phone TEXT
);

CREATE TABLE customers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  email TEXT,
  instagram TEXT,
  suburb TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE catering_tiers (
  id INTEGER PRIMARY KEY,
  min_guests INTEGER NOT NULL CHECK (min_guests > 0),
  max_guests INTEGER CHECK (max_guests >= min_guests),
  price_per_head_cents INTEGER NOT NULL CHECK (price_per_head_cents >= 0),
  mains_allowed INTEGER NOT NULL CHECK (mains_allowed > 0),
  sides_allowed INTEGER NOT NULL CHECK (sides_allowed > 0),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE catering_dishes (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('main', 'side')),
  name TEXT NOT NULL,
  description TEXT,
  photo_url TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE bookings (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers (id),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'quoted', 'payment_submitted', 'booked', 'completed', 'declined', 'cancelled')
  ),
  guests INTEGER NOT NULL CHECK (guests > 0),
  occasion TEXT NOT NULL,
  event_date TEXT NOT NULL,
  serve_time TEXT NOT NULL,
  method TEXT NOT NULL CHECK (method IN ('pickup', 'delivery')),
  address TEXT,
  dietary_notes TEXT,
  tier_id INTEGER NOT NULL REFERENCES catering_tiers (id),
  price_per_head_cents INTEGER NOT NULL CHECK (price_per_head_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  deposit_cents INTEGER NOT NULL CHECK (deposit_cents BETWEEN 0 AND total_cents),
  owner_note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX bookings_status ON bookings (status);
CREATE INDEX bookings_event_date ON bookings (event_date);
CREATE INDEX bookings_customer ON bookings (customer_id);

CREATE TABLE booking_dishes (
  booking_id INTEGER NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  dish_id INTEGER NOT NULL REFERENCES catering_dishes (id),
  dish_name TEXT NOT NULL,
  PRIMARY KEY (booking_id, dish_id)
);

CREATE TABLE drop_weeks (
  id INTEGER PRIMARY KEY,
  week_start TEXT NOT NULL UNIQUE,
  cutoff_at TEXT NOT NULL,
  -- Holds a JSON list of dates.
  pickup_days TEXT NOT NULL CHECK (json_valid(pickup_days)),
  pickup_window TEXT NOT NULL,
  max_orders INTEGER CHECK (max_orders >= 0),
  orders_held INTEGER NOT NULL DEFAULT 0 CHECK (orders_held >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'closed')),
  CHECK (max_orders IS NULL OR orders_held <= max_orders)
);

-- Allows only one live week at a time.
CREATE UNIQUE INDEX drop_weeks_one_live ON drop_weeks (status) WHERE status = 'live';

CREATE TABLE drop_items (
  id INTEGER PRIMARY KEY,
  drop_week_id INTEGER NOT NULL REFERENCES drop_weeks (id),
  name TEXT NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  -- The portions left are stock minus held.
  stock INTEGER NOT NULL CHECK (stock >= 0),
  held INTEGER NOT NULL DEFAULT 0 CHECK (held >= 0),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  photo_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  CHECK (held <= stock)
);

CREATE INDEX drop_items_week ON drop_items (drop_week_id);

CREATE TABLE orders (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  customer_id INTEGER NOT NULL REFERENCES customers (id),
  drop_week_id INTEGER NOT NULL REFERENCES drop_weeks (id),
  pickup_day TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'awaiting_payment' CHECK (
    status IN ('awaiting_payment', 'payment_submitted', 'paid', 'picked_up', 'cancelled')
  ),
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX orders_week_status ON orders (drop_week_id, status);
CREATE INDEX orders_customer ON orders (customer_id);

CREATE TABLE order_lines (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  drop_item_id INTEGER NOT NULL REFERENCES drop_items (id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  UNIQUE (order_id, drop_item_id)
);

CREATE TABLE payments (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('deposit', 'balance', 'drop')),
  booking_id INTEGER REFERENCES bookings (id),
  order_id INTEGER REFERENCES orders (id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  reference TEXT NOT NULL,
  receipt_no TEXT NOT NULL,
  screenshot_url TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'confirmed', 'rejected')),
  checked_by INTEGER REFERENCES owner_users (id),
  checked_at TEXT,
  reject_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (
    (kind = 'drop' AND order_id IS NOT NULL AND booking_id IS NULL)
    OR (kind <> 'drop' AND booking_id IS NOT NULL AND order_id IS NULL)
  )
);

-- Allows one waiting payment per booking or order.
CREATE UNIQUE INDEX payments_one_waiting_booking ON payments (booking_id) WHERE status = 'submitted';
CREATE UNIQUE INDEX payments_one_waiting_order ON payments (order_id) WHERE status = 'submitted';
-- Allows a receipt number to be confirmed only once.
CREATE UNIQUE INDEX payments_receipt_once ON payments (receipt_no) WHERE status = 'confirmed';

CREATE TABLE status_history (
  id INTEGER PRIMARY KEY,
  entity TEXT NOT NULL CHECK (entity IN ('booking', 'order')),
  entity_id INTEGER NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor TEXT NOT NULL CHECK (actor IN ('customer', 'owner', 'system')),
  at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX status_history_entity ON status_history (entity, entity_id);

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  booking_id INTEGER REFERENCES bookings (id),
  order_id INTEGER REFERENCES orders (id),
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at TEXT
);

CREATE INDEX notifications_unread ON notifications (created_at) WHERE read_at IS NULL;
