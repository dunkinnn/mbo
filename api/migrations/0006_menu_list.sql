-- The usual weekly drop price of a dish, or empty when it has none yet.
ALTER TABLE catering_dishes ADD COLUMN drop_price_cents INTEGER CHECK (drop_price_cents > 0);

-- Dishes sold in a weekly drop before now join the menu list, away from the catering menu.
INSERT INTO catering_dishes (kind, name, description, photo_url, active, drop_price_cents)
SELECT 'main', name, description, photo_url, 0, nullif(price_cents, 0)
FROM drop_items
WHERE id IN (SELECT max(id) FROM drop_items GROUP BY lower(name))
  AND lower(name) NOT IN (SELECT lower(name) FROM catering_dishes);
