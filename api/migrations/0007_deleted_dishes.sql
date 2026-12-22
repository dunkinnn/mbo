-- A deleted dish that is in a booking stays here, so the booking still shows it.
ALTER TABLE catering_dishes ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0 CHECK (deleted IN (0, 1));
