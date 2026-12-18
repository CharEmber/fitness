import type { Lift } from "./types";

// "bench 3x8 45", "squat 5 x 5 @ 135", "pushups 3x15" (no weight = bodyweight).
// Anything else, like "plank" or "leg day warmup", is kept as written.
export function parseLift(text: string): Lift | null {
  const words = text.trim().replace(/\s+/g, " ");
  if (!words) return null;
  const plain: Lift = { exercise: words.slice(0, 80), sets: 1, reps: 1, weight_lb: null };
  const m = words.match(/^(.+?)\s+(\d+)\s*[x×]\s*(\d+)(?:\s*(?:@|at)?\s*(\d+(?:\.\d+)?)\s*(?:lbs?|#)?)?$/i);
  if (!m) return plain;
  const sets = Number(m[2]);
  const reps = Number(m[3]);
  if (sets < 1 || sets > 50 || reps < 1 || reps > 500) return plain;
  return { exercise: m[1].trim().replace(/\s+/g, " "), sets, reps, weight_lb: m[4] ? Number(m[4]) : null };
}

export function liftText(l: Lift): string {
  const weight = l.weight_lb != null ? ` @ ${l.weight_lb} lb` : "";
  if (l.sets === 1 && l.reps === 1) return `${l.exercise}${weight}`;
  return `${l.exercise} ${l.sets}×${l.reps}${weight}`;
}
