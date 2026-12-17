import { exec, query, queryOne } from "../data/db";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_KEY = 5;
const MAX_GLOBAL = 20;

// Seconds the caller must wait before another attempt, or 0 if allowed.
export async function loginRetryAfterSeconds(key: string): Promise<number> {
  const now = Date.now();
  const since = now - WINDOW_MS;
  await exec("DELETE FROM login_attempts WHERE at < ?", since);

  const mine = await query<{ at: number }>(
    "SELECT at FROM login_attempts WHERE key = ? AND at >= ? ORDER BY at ASC",
    key,
    since,
  );
  const all = await queryOne<{ n: number; oldest: number | null }>(
    "SELECT COUNT(*) AS n, MIN(at) AS oldest FROM login_attempts WHERE at >= ?",
    since,
  );

  let blockedSince: number | null = null;
  if (mine.length >= MAX_PER_KEY) blockedSince = mine[0].at;
  else if (all && all.n >= MAX_GLOBAL && all.oldest !== null) blockedSince = all.oldest;

  return blockedSince === null ? 0 : Math.max(1, Math.ceil((blockedSince + WINDOW_MS - now) / 1000));
}

export async function recordLoginFailure(key: string): Promise<void> {
  await exec("INSERT INTO login_attempts (key, at) VALUES (?, ?)", key, Date.now());
}

export async function clearLoginFailures(key: string): Promise<void> {
  await exec("DELETE FROM login_attempts WHERE key = ?", key);
}
