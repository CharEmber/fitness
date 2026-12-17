-- One row per thing you did. "Did I go?" is just: is there a row for that day.
CREATE TABLE activities (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  date        TEXT NOT NULL,              -- YYYY-MM-DD, the user's local day
  kind        TEXT NOT NULL CHECK (kind IN ('strength','cardio','other')),
  label       TEXT NOT NULL,              -- e.g. Push, Legs, Run, Incline walk, Mobility
  minutes     INTEGER,                    -- optional
  distance_mi REAL,                       -- optional (cardio)
  effort      INTEGER CHECK (effort BETWEEN 1 AND 5),  -- optional: how hard it felt
  notes       TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX activities_date ON activities (date);

-- Optional lifting detail: one line like "Bench 3 x 8 @ 45 lb".
CREATE TABLE lifts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  exercise    TEXT NOT NULL,
  sets        INTEGER NOT NULL DEFAULT 1,
  reps        INTEGER NOT NULL DEFAULT 1,
  weight_lb   REAL                        -- NULL = bodyweight
);
CREATE INDEX lifts_activity ON lifts (activity_id);
CREATE INDEX lifts_exercise ON lifts (exercise);

-- Suggested focus for each weekday (0 = Sunday ... 6 = Saturday). Editable.
CREATE TABLE plan (
  weekday INTEGER PRIMARY KEY CHECK (weekday BETWEEN 0 AND 6),
  kind    TEXT NOT NULL CHECK (kind IN ('strength','cardio','other','rest')),
  label   TEXT NOT NULL
);
INSERT INTO plan (weekday, kind, label) VALUES
  (0, 'rest',     'Rest'),
  (1, 'strength', 'Push'),
  (2, 'cardio',   'Run / intervals'),
  (3, 'strength', 'Pull'),
  (4, 'cardio',   'Easy cardio'),
  (5, 'strength', 'Legs'),
  (6, 'cardio',   'Long cardio');

CREATE TABLE goals (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT NOT NULL CHECK (kind IN ('weekly_workouts','weekly_cardio_minutes','lift_weight','cardio_distance')),
  target     REAL NOT NULL,
  exercise   TEXT,                        -- for lift_weight
  created_at INTEGER NOT NULL
);
INSERT INTO goals (kind, target, created_at) VALUES ('weekly_workouts', 4, 0);
