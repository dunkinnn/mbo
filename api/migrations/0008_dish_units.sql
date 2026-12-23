-- How the weekly drop price is sold, such as 5 serves or per kg, or empty for one portion.
ALTER TABLE catering_dishes ADD COLUMN drop_unit TEXT;
