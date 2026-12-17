import type { Lift } from "./types";

// "bench 3x8 45", "squat 5 x 5 @ 135", "pushups 3x15" (no weight = bodyweight)
export function parseLift(text: string): Lift | null {
  const m = text.trim().match(/^(.+?)\s+(\d+)\s*[x×]\s*(\d+)(?:\s*(?:@|at)?\s*(\d+(?:\.\d+)?)\s*(?:lbs?|#)?)?$/i);
  if (!m) return null;
  const sets = Number(m[2]);
  const reps = Number(m[3]);
  if (sets < 1 || sets > 50 || reps < 1 || reps > 500) return null;
  return { exercise: m[1].trim().replace(/\s+/g, " "), sets, reps, weight_lb: m[4] ? Number(m[4]) : null };
}

export function liftText(l: Lift): string {
  return `${l.exercise} ${l.sets}×${l.reps}${l.weight_lb != null ? ` @ ${l.weight_lb} lb` : ""}`;
}
