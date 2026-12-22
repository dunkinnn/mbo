-- Run once on the new live database. The owner then fills in the rest in the dashboard.
INSERT INTO settings (id, business_name, payid, payid_name)
VALUES (1, 'Made by Ojeh', '[04xx xxx xxx]', '[PayID name]');

INSERT INTO catering_tiers (id, min_guests, max_guests, price_per_head_cents, mains_allowed, sides_allowed)
VALUES
  (1, 20, 39, 3800, 2, 2),
  (2, 40, 69, 3500, 2, 3),
  (3, 70, 99, 3200, 3, 3),
  (4, 100, NULL, 2900, 3, 4);
