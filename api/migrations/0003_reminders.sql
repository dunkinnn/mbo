-- Links an alert to a weekly drop, and stops a reminder from being added twice.
ALTER TABLE notifications ADD COLUMN drop_week_id INTEGER REFERENCES drop_weeks (id);
ALTER TABLE notifications ADD COLUMN once_key TEXT;
CREATE UNIQUE INDEX notifications_once ON notifications (once_key);
