import { getCloudflareContext } from "@opennextjs/cloudflare";

// The few D1 methods this app uses, described here instead of pulling in Cloudflare's full type
// package (which replaces the standard web types project-wide).
interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  all<T>(): Promise<{ results: T[] }>;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes?: number; last_row_id?: number } }>;
}

export interface D1Like {
  prepare(sql: string): D1Statement;
  batch(statements: D1Statement[]): Promise<unknown[]>;
}

export async function getDb(): Promise<D1Like> {
  const { env } = await getCloudflareContext({ async: true });
  return (env as unknown as { DB: D1Like }).DB;
}

// D1 rejects undefined bind values; treat them as NULL.
function clean(params: unknown[]): unknown[] {
  return params.map((p) => (p === undefined ? null : p));
}

export async function query<T>(sql: string, ...params: unknown[]): Promise<T[]> {
  const db = await getDb();
  const result = await db.prepare(sql).bind(...clean(params)).all<T>();
  return result.results;
}

export async function queryOne<T>(sql: string, ...params: unknown[]): Promise<T | null> {
  const db = await getDb();
  return db.prepare(sql).bind(...clean(params)).first<T>();
}

// Returns how many rows the statement changed.
export async function exec(sql: string, ...params: unknown[]): Promise<number> {
  const db = await getDb();
  const result = await db.prepare(sql).bind(...clean(params)).run();
  return result.meta.changes ?? 0;
}

// Inserts a row and returns its new id.
export async function insert(sql: string, ...params: unknown[]): Promise<number> {
  const db = await getDb();
  const result = await db.prepare(sql).bind(...clean(params)).run();
  return result.meta.last_row_id ?? 0;
}

// Runs several statements as one all-or-nothing transaction.
export async function batch(statements: { sql: string; params: unknown[] }[]): Promise<void> {
  const db = await getDb();
  await db.batch(statements.map((s) => db.prepare(s.sql).bind(...clean(s.params))));
}

export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}
