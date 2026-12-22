ALTER TABLE settings ADD COLUMN instagram TEXT NOT NULL DEFAULT 'madeby.ojeh';
ALTER TABLE settings ADD COLUMN logo_url TEXT;
-- An alert that is off is still saved, but it starts as read.
ALTER TABLE settings ADD COLUMN alert_requests INTEGER NOT NULL DEFAULT 1 CHECK (alert_requests IN (0, 1));
ALTER TABLE settings ADD COLUMN alert_payments INTEGER NOT NULL DEFAULT 1 CHECK (alert_payments IN (0, 1));
ALTER TABLE settings ADD COLUMN alert_orders INTEGER NOT NULL DEFAULT 1 CHECK (alert_orders IN (0, 1));
