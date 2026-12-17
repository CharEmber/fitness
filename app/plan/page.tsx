"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/clientApi";
import { todayStr, WEEKDAY_NAMES } from "@/lib/dates";
import { goalProgress } from "@/lib/stats";
import type { Goal, GoalKind, PlanDay, PlanKind } from "@/lib/types";
import { buttonClass, cardClass, dangerLinkClass, inputClass } from "@/lib/ui";
import { useActivities } from "@/lib/useActivities";

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
const KIND_OPTIONS: { v: PlanKind; t: string }[] = [
  { v: "strength", t: "Weights" },
  { v: "cardio", t: "Cardio" },
  { v: "other", t: "Other" },
  { v: "rest", t: "Rest" },
];
const GOAL_OPTIONS: { v: GoalKind; t: string; unit: string }[] = [
  { v: "weekly_workouts", t: "Active days per week", unit: "days" },
  { v: "weekly_cardio_minutes", t: "Cardio minutes per week", unit: "min" },
  { v: "lift_weight", t: "Lift a weight for an exercise", unit: "lb" },
  { v: "cardio_distance", t: "Go a distance in one session", unit: "mi" },
];

export default function PlanPage() {
  const { acts } = useActivities(365);
  const [plan, setPlan] = useState<PlanDay[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [gKind, setGKind] = useState<GoalKind>("weekly_cardio_minutes");
  const [gTarget, setGTarget] = useState("");
  const [gExercise, setGExercise] = useState("");

  const load = useCallback(async () => {
    try {
      setPlan(await api<PlanDay[]>("/api/plan"));
      setGoals(await api<Goal[]>("/api/goals"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't load.");
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function savePlan(p: PlanDay) {
    setPlan((cur) => cur.map((x) => (x.weekday === p.weekday ? p : x)));
    try {
      await api("/api/plan", { method: "PUT", body: JSON.stringify(p) });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save.");
    }
  }

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await api("/api/goals", { method: "POST", body: JSON.stringify({ kind: gKind, target: Number(gTarget), exercise: gExercise }) });
      setGTarget("");
      setGExercise("");
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Couldn't save.");
    }
  }

  async function delGoal(id: number) {
    await api(`/api/goals/${id}`, { method: "DELETE" });
    await load();
  }

  const today = todayStr();
  const exercises = [...new Set(acts.flatMap((a) => a.lifts.map((l) => l.exercise)))];

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Plan & goals</h1>
      {err && <p className="text-red-600 text-sm">{err}</p>}

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Weekly plan</h2>
        <p className="text-sm text-zinc-500">A suggestion for each day. It powers the one-tap button on Today; you can always log something else.</p>
        {ORDER.map((wd) => {
          const p = plan.find((x) => x.weekday === wd);
          if (!p) return null;
          return (
            <div key={wd} className="flex items-center gap-2">
              <span className="w-12 text-sm font-medium">{WEEKDAY_NAMES[wd].slice(0, 3)}</span>
              <select value={p.kind} onChange={(e) => savePlan({ ...p, kind: e.target.value as PlanKind })} className={`${inputClass} !w-28`}>
                {KIND_OPTIONS.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.t}
                  </option>
                ))}
              </select>
              <input defaultValue={p.label} onBlur={(e) => e.target.value.trim() && e.target.value !== p.label && savePlan({ ...p, label: e.target.value.trim() })} className={inputClass} />
            </div>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Goals</h2>
        {goals.map((g) => {
          const pr = goalProgress(g, acts, today);
          const pct = Math.min(100, Math.round((pr.current / g.target) * 100));
          return (
            <div key={g.id} className={cardClass}>
              <div className="flex justify-between items-start gap-2">
                <div>
                  <p className="font-medium">{pr.title}</p>
                  <p className="text-sm text-zinc-500">
                    {Math.round(pr.current * 10) / 10} / {g.target} {pr.unit}
                    {g.kind.startsWith("weekly") ? " this week" : " best so far"}
                  </p>
                </div>
                <button className={dangerLinkClass} onClick={() => delGoal(g.id)}>
                  remove
                </button>
              </div>
              <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 mt-3 overflow-hidden">
                <div className="h-full bg-orange-600" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
        <form onSubmit={addGoal} className={`${cardClass} flex flex-col gap-3`}>
          <span className="text-sm font-medium">Add a goal</span>
          <select value={gKind} onChange={(e) => setGKind(e.target.value as GoalKind)} className={inputClass}>
            {GOAL_OPTIONS.map((o) => (
              <option key={o.v} value={o.v}>
                {o.t}
              </option>
            ))}
          </select>
          {gKind === "lift_weight" && (
            <>
              <input list="ex-list" placeholder="Exercise (e.g. Squat)" value={gExercise} onChange={(e) => setGExercise(e.target.value)} className={inputClass} />
              <datalist id="ex-list">
                {exercises.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </>
          )}
          <input type="number" inputMode="decimal" step="any" min={0} required placeholder={`Target (${GOAL_OPTIONS.find((o) => o.v === gKind)?.unit})`} value={gTarget} onChange={(e) => setGTarget(e.target.value)} className={inputClass} />
          <button className={buttonClass}>Add goal</button>
        </form>
      </section>
    </div>
  );
}
