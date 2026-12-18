-- Two people share the app (Charlotte, Travis). Everything that is "yours" gets a person column.
-- Existing rows stay Charlotte's. Travis starts with a copy of the default plan, goal and quick-log choices.
ALTER TABLE activities ADD COLUMN person TEXT NOT NULL DEFAULT 'charlotte';
ALTER TABLE goals ADD COLUMN person TEXT NOT NULL DEFAULT 'charlotte';
ALTER TABLE lookup_categories ADD COLUMN person TEXT NOT NULL DEFAULT 'charlotte';
CREATE INDEX activities_person_date ON activities (person, date);

-- plan was keyed by weekday alone; rebuild keyed by (person, weekday).
CREATE TABLE plan_new (
  person  TEXT NOT NULL,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  kind    TEXT NOT NULL CHECK (kind IN ('strength','cardio','other','rest')),
  label   TEXT NOT NULL,
  PRIMARY KEY (person, weekday)
);
INSERT INTO plan_new (person, weekday, kind, label) SELECT 'charlotte', weekday, kind, label FROM plan;
INSERT INTO plan_new (person, weekday, kind, label) SELECT 'travis', weekday, kind, label FROM plan;
DROP TABLE plan;
ALTER TABLE plan_new RENAME TO plan;

INSERT INTO goals (kind, target, exercise, created_at, person) VALUES ('weekly_workouts', 4, NULL, 0, 'travis');

-- Travis's own copy of the quick-log choices (category ids 1-3 are the seeded ones).
INSERT INTO lookup_categories (name, kind, sort_order, person) VALUES ('Weights','strength',1,'travis'),('Cardio','cardio',2,'travis'),('Other','other',3,'travis');
INSERT INTO lookup_items (category_id, name, sort_order)
  SELECT t.id, i.name, i.sort_order FROM lookup_items i
  JOIN lookup_categories c ON c.id = i.category_id AND c.person = 'charlotte'
  JOIN lookup_categories t ON t.person = 'travis' AND t.sort_order = c.sort_order AND t.name = c.name
  WHERE c.id IN (1,2,3);
