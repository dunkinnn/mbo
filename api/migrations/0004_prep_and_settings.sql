-- Holds one row for each prep job that is done.
CREATE TABLE booking_prep (
  booking_id INTEGER NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
  step TEXT NOT NULL,
  PRIMARY KEY (booking_id, step)
);

ALTER TABLE settings ADD COLUMN pickup_address TEXT;
ALTER TABLE settings ADD COLUMN delivery_info TEXT;
ALTER TABLE settings ADD COLUMN reply_hours INTEGER CHECK (reply_hours > 0);
