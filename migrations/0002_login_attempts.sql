-- Failed-login log used for throttling. Lives in the database because Workers requests
-- can land on different instances, so in-memory counters would not hold.
CREATE TABLE login_attempts (
  key TEXT NOT NULL,
  at  INTEGER NOT NULL
);
CREATE INDEX login_attempts_key_at ON login_attempts (key, at);
CREATE INDEX login_attempts_at ON login_attempts (at);
