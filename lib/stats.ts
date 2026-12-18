import { addDays, weekStart } from "./dates";
import type { Activity, Goal, LookupCategory } from "./types";

export function inWeek(acts: Activity[], monday: string): Activity[] {
  const end = addDays(monday, 6);
  return acts.filter((a) => a.date >= monday && a.date <= end);
}

export const countDays = (acts: Activity[]) => new Set(acts.map((a) => a.date)).size;
export const sumMinutes = (acts: Activity[], kind?: string) =>
  acts.filter((a) => !kind || a.kind === kind).reduce((s, a) => s + (a.minutes ?? 0), 0);
export const sumMiles = (acts: Activity[]) => acts.reduce((s, a) => s + (a.distance_mi ?? 0), 0);

export function weeklySeries(acts: Activity[], today: string, weeks: number) {
  const thisMonday = weekStart(today);
  const out = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const monday = addDays(thisMonday, -7 * i);
    const w = inWeek(acts, monday);
    out.push({
      monday,
      days: countDays(w),
      strength: w.filter((a) => a.kind === "strength").length,
      cardioMin: sumMinutes(w, "cardio"),
      miles: Math.round(sumMiles(w) * 10) / 10,
    });
  }
  return out;
}

// Consecutive weeks (ending this week or last) that hit the weekly-workout target.
export function weekStreak(acts: Activity[], today: string, target: number): number {
  let monday = weekStart(today);
  let streak = 0;
  if (countDays(inWeek(acts, monday)) >= target) streak++;
  monday = addDays(monday, -7);
  for (let i = 0; i < 104; i++) {
    if (countDays(inWeek(acts, monday)) >= target) streak++;
    else break;
    monday = addDays(monday, -7);
  }
  return streak;
}

export function bestLift(acts: Activity[], exercise: string): number {
  let best = 0;
  for (const a of acts) for (const l of a.lifts) if (l.exercise.toLowerCase() === exercise.toLowerCase()) best = Math.max(best, l.weight_lb ?? 0);
  return best;
}

// For your own goals: which workouts count, and what to call the thing being counted.
export function customMatch(g: Goal, lookups: LookupCategory[]): { name: string; matches: (a: Activity) => boolean } {
  const ref = g.exercise ?? "";
  if (ref.startsWith("item:")) {
    const name = ref.slice(5);
    return { name, matches: (a) => a.label.toLowerCase() === name.toLowerCase() };
  }
  const cat = lookups.find((c) => `cat:${c.id}` === ref);
  const labels = new Set(cat?.items.map((i) => i.name.toLowerCase()));
  return { name: cat?.name ?? "(removed category)", matches: (a) => !!cat && a.kind === cat.kind && labels.has(a.label.toLowerCase()) };
}

export const customValue = (g: Goal, acts: Activity[]) => (g.kind === "weekly_minutes" ? sumMinutes(acts) : acts.length);

export function goalProgress(g: Goal, acts: Activity[], today: string, lookups: LookupCategory[] = []): { current: number; unit: string; title: string } {
  const week = inWeek(acts, weekStart(today));
  switch (g.kind) {
    case "weekly_times":
    case "weekly_minutes": {
      const m = customMatch(g, lookups);
      const unit = g.kind === "weekly_times" ? "times" : "min";
      const title = g.kind === "weekly_times" ? `${m.name}: ${g.target} ${g.target === 1 ? "time" : "times"} a week` : `${m.name}: ${g.target} minutes a week`;
      return { current: customValue(g, week.filter(m.matches)), unit, title };
    }
    case "weekly_workouts":
      return { current: countDays(week), unit: "days", title: `${g.target} active days a week` };
    case "weekly_cardio_minutes":
      return { current: sumMinutes(week, "cardio"), unit: "min", title: `${g.target} cardio minutes a week` };
    case "lift_weight":
      return { current: bestLift(acts, g.exercise ?? ""), unit: "lb", title: `${g.exercise}: ${g.target} lb` };
    case "cardio_distance":
      return { current: Math.max(0, ...acts.filter((a) => a.kind === "cardio").map((a) => a.distance_mi ?? 0)), unit: "mi", title: `One cardio session of ${g.target} mi` };
  }
}
