-- Own goals: "weekly_times" / "weekly_minutes" of one Lookups category or button.
-- The target of the goal is kept in "exercise" as cat:<category id> or item:<button name>.
-- Rebuild goals to drop the old CHECK that only allowed four kinds (the API validates the kind).
CREATE TABLE goals_new (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT NOT NULL,
  target     REAL NOT NULL,
  exercise   TEXT,
  created_at INTEGER NOT NULL,
  person     TEXT NOT NULL DEFAULT 'charlotte'
);
INSERT INTO goals_new (id, kind, target, exercise, created_at, person) SELECT id, kind, target, exercise, created_at, person FROM goals;
DROP TABLE goals;
ALTER TABLE goals_new RENAME TO goals;
