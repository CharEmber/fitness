-- Editable quick-log choices. A category (Weights, Cardio, Other, or your own) holds items (Push, Run, ...).
-- "kind" says how a category counts in stats: strength, cardio or other.
CREATE TABLE lookup_categories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK (kind IN ('strength','cardio','other')),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE lookup_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER NOT NULL REFERENCES lookup_categories(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX lookup_items_cat ON lookup_items (category_id);

INSERT INTO lookup_categories (id, name, kind, sort_order) VALUES (1,'Weights','strength',1),(2,'Cardio','cardio',2),(3,'Other','other',3);
INSERT INTO lookup_items (category_id, name, sort_order) VALUES
 (1,'Push',1),(1,'Pull',2),(1,'Legs',3),(1,'Upper',4),(1,'Lower',5),(1,'Full body',6),(1,'Core',7),
 (2,'Run',1),(2,'Walk',2),(2,'Incline walk',3),(2,'Bike',4),(2,'Row',5),(2,'Elliptical',6),(2,'Stairs',7),(2,'Swim',8),(2,'Intervals',9),
 (3,'Mobility',1),(3,'Knee rehab',2),(3,'Class',3),(3,'Sport',4),(3,'Yoga',5);
