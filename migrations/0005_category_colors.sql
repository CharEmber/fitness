-- Each Lookups category has a color (a name from lib/colors.ts) used across the app.
ALTER TABLE lookup_categories ADD COLUMN color TEXT NOT NULL DEFAULT 'orange';
UPDATE lookup_categories SET color = CASE kind WHEN 'strength' THEN 'orange' WHEN 'cardio' THEN 'blue' ELSE 'purple' END;
