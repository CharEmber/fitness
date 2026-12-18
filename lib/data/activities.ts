import { batch, exec, insert, query, queryOne } from "./db";
import type { Activity, Kind, Lift } from "../types";

type ActRow = Omit<Activity, "lifts">;
interface LiftRow extends Lift {
  activity_id: number;
}

const KINDS = new Set(["strength", "cardio", "other"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface ActivityInput {
  date: string;
  kind: Kind;
  label: string;
  minutes: number | null;
  distance_mi: number | null;
  effort: number | null;
  notes: string | null;
  lifts: Lift[];
}

function numOrNull(v: unknown, min: number, max: number, name: string, int = false): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) throw new Error(`Invalid ${name}.`);
  return n;
}

export function parseActivity(raw: unknown): ActivityInput {
  const b = (raw ?? {}) as Record<string, unknown>;
  const date = typeof b.date === "string" ? b.date : "";
  if (!DATE_RE.test(date)) throw new Error("Invalid date.");
  const kind = typeof b.kind === "string" ? b.kind : "";
  if (!KINDS.has(kind)) throw new Error("Invalid kind.");
  const label = typeof b.label === "string" ? b.label.trim().slice(0, 60) : "";
  if (!label) throw new Error("Pick what you did.");
  const lifts = Array.isArray(b.lifts) ? b.lifts : [];
  if (lifts.length > 40) throw new Error("Too many exercises.");
  return {
    date,
    kind: kind as Kind,
    label,
    minutes: numOrNull(b.minutes, 1, 1440, "minutes", true),
    distance_mi: numOrNull(b.distance_mi, 0.01, 500, "distance"),
    effort: numOrNull(b.effort, 1, 5, "effort", true),
    notes: typeof b.notes === "string" && b.notes.trim() ? b.notes.trim().slice(0, 1000) : null,
    lifts: lifts.map((l) => {
      const x = (l ?? {}) as Record<string, unknown>;
      const exercise = typeof x.exercise === "string" ? x.exercise.trim().slice(0, 80) : "";
      if (!exercise) throw new Error("Exercise needs a name.");
      return {
        exercise,
        sets: numOrNull(x.sets, 1, 50, "sets", true) ?? 1,
        reps: numOrNull(x.reps, 1, 500, "reps", true) ?? 1,
        weight_lb: numOrNull(x.weight_lb, 0, 2000, "weight"),
      };
    }),
  };
}

export async function listActivities(person: string, from: string, to: string): Promise<Activity[]> {
  const acts = await query<ActRow>(
    "SELECT id, date, kind, label, minutes, distance_mi, effort, notes FROM activities WHERE person = ? AND date >= ? AND date <= ? ORDER BY date DESC, id DESC",
    person,
    from,
    to,
  );
  const lifts = await query<LiftRow>(
    "SELECT l.id, l.activity_id, l.exercise, l.sets, l.reps, l.weight_lb FROM lifts l JOIN activities a ON a.id = l.activity_id WHERE a.person = ? AND a.date >= ? AND a.date <= ? ORDER BY l.id",
    person,
    from,
    to,
  );
  const byAct = new Map<number, Lift[]>();
  for (const l of lifts) {
    const list = byAct.get(l.activity_id) ?? [];
    list.push({ id: l.id, exercise: l.exercise, sets: l.sets, reps: l.reps, weight_lb: l.weight_lb });
    byAct.set(l.activity_id, list);
  }
  return acts.map((a) => ({ ...a, lifts: byAct.get(a.id) ?? [] }));
}

const LIFT_SQL = "INSERT INTO lifts (activity_id, exercise, sets, reps, weight_lb) VALUES (?, ?, ?, ?, ?)";

export async function createActivity(person: string, a: ActivityInput): Promise<number> {
  const id = await insert(
    "INSERT INTO activities (date, kind, label, minutes, distance_mi, effort, notes, created_at, person) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    a.date, a.kind, a.label, a.minutes, a.distance_mi, a.effort, a.notes, Date.now(), person,
  );
  if (a.lifts.length) {
    await batch(a.lifts.map((l) => ({ sql: LIFT_SQL, params: [id, l.exercise, l.sets, l.reps, l.weight_lb] })));
  }
  return id;
}

export async function updateActivity(person: string, id: number, a: ActivityInput): Promise<boolean> {
  const exists = await queryOne<{ id: number }>("SELECT id FROM activities WHERE id = ? AND person = ?", id, person);
  if (!exists) return false;
  await batch([
    {
      sql: "UPDATE activities SET date=?, kind=?, label=?, minutes=?, distance_mi=?, effort=?, notes=? WHERE id=?",
      params: [a.date, a.kind, a.label, a.minutes, a.distance_mi, a.effort, a.notes, id],
    },
    { sql: "DELETE FROM lifts WHERE activity_id = ?", params: [id] },
    ...a.lifts.map((l) => ({ sql: LIFT_SQL, params: [id, l.exercise, l.sets, l.reps, l.weight_lb] })),
  ]);
  return true;
}

export async function deleteActivity(person: string, id: number): Promise<boolean> {
  const mine = await queryOne<{ id: number }>("SELECT id FROM activities WHERE id = ? AND person = ?", id, person);
  if (!mine) return false;
  await exec("DELETE FROM lifts WHERE activity_id = ?", id);
  return (await exec("DELETE FROM activities WHERE id = ?", id)) > 0;
}
