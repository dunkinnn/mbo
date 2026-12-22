-- Local placeholder data only, never run this on the live database.
-- Names in square brackets and all numbers below wait on the owner.

INSERT INTO settings (id, business_name, payid, payid_name, deposit_percent, lead_time_days, alert_phone)
VALUES (1, 'Made by Ojeh', '[04xx xxx xxx]', '[PayID name]', NULL, NULL, '[04xx xxx xxx]');

INSERT INTO catering_tiers (id, min_guests, max_guests, price_per_head_cents, mains_allowed, sides_allowed)
VALUES
  (1, 20, 39, 3800, 2, 2),
  (2, 40, 69, 3500, 2, 3),
  (3, 70, 99, 3200, 3, 3),
  (4, 100, NULL, 2900, 3, 4);

INSERT INTO catering_dishes (id, kind, name, description, sort_order)
VALUES
  (1, 'main', '[Main 1]', '[Description]', 1),
  (2, 'main', '[Main 2]', '[Description]', 2),
  (3, 'main', '[Main 3]', '[Description]', 3),
  (4, 'side', '[Side 1]', '[Description]', 1),
  (5, 'side', '[Side 2]', '[Description]', 2),
  (6, 'side', '[Side 3]', '[Description]', 3),
  (7, 'side', '[Side 4]', '[Description]', 4);

INSERT INTO customers (id, name, phone, email, instagram)
VALUES
  (1, 'Sample A.', '04xx xxx xxx', 'sample.a@example.com', 'sample.a'),
  -- This number is reserved for fiction, so it never reaches a real person.
  (2, 'Sample B.', '0491570006', 'sample.b@example.com', NULL);

INSERT INTO refs (id) VALUES (1041), (1042), (1043);

INSERT INTO bookings (
  id, ref, customer_id, status, guests, occasion, event_date, serve_time, method,
  tier_id, price_per_head_cents, total_cents, deposit_cents
)
VALUES
  (1, 'MBO-1041', 1, 'requested', 40, 'Birthday', '2030-01-12', '18:00', 'pickup', 2, 3500, 140000, 0),
  -- Open /book/pay/MBO-1043 to test the deposit page.
  (2, 'MBO-1043', 2, 'quoted', 40, 'Birthday', '2030-01-19', '18:00', 'pickup', 2, 3500, 140000, 42000);

INSERT INTO booking_dishes (booking_id, dish_id, dish_name)
VALUES (1, 1, '[Main 1]'), (1, 4, '[Side 1]'), (2, 1, '[Main 1]'), (2, 4, '[Side 1]');

INSERT INTO drop_weeks (id, week_start, cutoff_at, pickup_days, pickup_window, max_orders, orders_held, status)
VALUES (1, '2030-01-07', '2030-01-09T09:00:00Z', '["2030-01-11","2030-01-12"]', '[Pickup window]', 60, 1, 'live');

-- These items show the in stock, only a few left and sold out badges.
INSERT INTO drop_items (id, drop_week_id, name, description, price_cents, stock, held, sort_order)
VALUES
  (1, 1, '[Drop item 1]', '[Description]', 1500, 25, 2, 1),
  (2, 1, '[Drop item 2]', '[Description]', 1500, 4, 0, 2),
  (3, 1, '[Drop item 3]', '[Description]', 1500, 0, 0, 3);

INSERT INTO orders (id, ref, customer_id, drop_week_id, pickup_day, status, total_cents)
VALUES (1, 'MBO-1042', 1, 1, '2030-01-11', 'payment_submitted', 3000);

INSERT INTO order_lines (order_id, drop_item_id, qty, price_cents)
VALUES (1, 1, 2, 1500);

INSERT INTO payments (kind, order_id, amount_cents, reference, receipt_no)
VALUES ('drop', 1, 3000, 'MBO-1042', '8XK2 29QA');

INSERT INTO status_history (entity, entity_id, from_status, to_status, actor)
VALUES
  ('booking', 1, NULL, 'requested', 'customer'),
  ('booking', 2, NULL, 'requested', 'customer'),
  ('booking', 2, 'requested', 'quoted', 'owner'),
  ('order', 1, NULL, 'awaiting_payment', 'customer'),
  ('order', 1, 'awaiting_payment', 'payment_submitted', 'customer');

INSERT INTO notifications (booking_id, order_id, kind, body)
VALUES
  (1, NULL, 'booking_requested', 'MBO-1041: new request, 40 guests'),
  (NULL, 1, 'payment_submitted', 'MBO-1042: $30 sent, receipt 8XK2 29QA');
