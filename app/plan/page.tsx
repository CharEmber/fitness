"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/clientApi";
import { todayStr, WEEKDAY_NAMES } from "@/lib/dates";
import { goalProgress } from "@/lib/stats";
import type { Goal, GoalKind, LookupCategory, PlanDay, PlanKind } from "@/lib/types";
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
  const [lookups, setLookups] = useState<LookupCategory[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [gKind, setGKind] = useState("weekly_cardio_minutes");
  const [gTarget, setGTarget] = useState("");
  const [gExercise, setGExercise] = useState("");
  const [gPer, setGPer] = useState<"weekly_times" | "weekly_minutes">("weekly_times");
  const [removing, setRemoving] = useState<{ id: number; title: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setPlan(await api<PlanDay[]>("/api/plan"));
      setGoals(await api<Goal[]>("/api/goals"));
      setLookups(await api<LookupCategory[]>("/api/lookups"));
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

  // Switching type also picks a matching name, so a day never says "Weights: Run".
  function changeKind(p: PlanDay, kind: PlanKind) {
    const first = lookups.find((c) => c.kind === kind && c.items.length > 0)?.items[0].name;
    const label = kind === "rest" ? "Rest" : (first ?? KIND_OPTIONS.find((o) => o.v === kind)!.t);
    savePlan({ ...p, kind, label });
  }

  // The picker holds either a built-in goal type, or a Lookups category / button ("cat:1", "item:Yoga").
  const custom = gKind.includes(":");
  const unit = custom ? (gPer === "weekly_times" ? "times" : "min") : GOAL_OPTIONS.find((o) => o.v === gKind)?.unit;

  async function addGoal(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await api("/api/goals", { method: "POST", body: JSON.stringify({ kind: custom ? gPer : gKind, target: Number(gTarget), exercise: custom ? gKind : gExercise }) });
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
          const groups = lookups.filter((c) => c.kind === p.kind && c.items.length > 0);
          // Keep a saved name that is no longer (or never was) in Lookups selectable.
          const listed = groups.some((c) => c.items.some((i) => i.name === p.label));
          return (
            <div key={wd} className="flex items-center gap-2">
              <span className="w-12 text-sm font-medium">{WEEKDAY_NAMES[wd].slice(0, 3)}</span>
              <select value={p.kind} onChange={(e) => changeKind(p, e.target.value as PlanKind)} className={`${inputClass} !w-28`}>
                {KIND_OPTIONS.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.t}
                  </option>
                ))}
              </select>
              <select aria-label={`${WEEKDAY_NAMES[wd]} workout`} value={p.label} disabled={p.kind === "rest"} onChange={(e) => savePlan({ ...p, label: e.target.value })} className={`${inputClass} disabled:opacity-50`}>
                {!listed && <option value={p.label}>{p.label}</option>}
                {groups.map((c) => (
                  <optgroup key={c.id} label={c.name}>
                    {c.items.map((i) => (
                      <option key={i.id} value={i.name}>
                        {i.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Goals</h2>
        {goals.map((g) => {
          const pr = goalProgress(g, acts, today, lookups);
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
                <button className={dangerLinkClass} onClick={() => setRemoving({ id: g.id, title: pr.title })}>
                  remove
                </button>
              </div>
              <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 mt-3 overflow-hidden">
                <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
        <form onSubmit={addGoal} className={`${cardClass} flex flex-col gap-3`}>
          <span className="text-sm font-medium">Add a goal</span>
          <select aria-label="What is the goal for?" value={gKind} onChange={(e) => setGKind(e.target.value)} className={inputClass}>
            <optgroup label="Overall">
              {GOAL_OPTIONS.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.t}
                </option>
              ))}
            </optgroup>
            {lookups.map((c) => (
              <optgroup key={c.id} label={c.name}>
                <option value={`cat:${c.id}`}>Anything in {c.name}</option>
                {c.items.map((i) => (
                  <option key={i.id} value={`item:${i.name}`}>
                    {i.name}
                  </option>
                ))}
              </optgroup>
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
          <div className="flex gap-2">
            <input type="number" inputMode="decimal" step="any" min={0} required placeholder={`Target (${unit})`} value={gTarget} onChange={(e) => setGTarget(e.target.value)} className={inputClass} />
            {custom && (
              <select aria-label="Times or minutes" value={gPer} onChange={(e) => setGPer(e.target.value as typeof gPer)} className={inputClass}>
                <option value="weekly_times">times a week</option>
                <option value="weekly_minutes">minutes a week</option>
              </select>
            )}
          </div>
          <button className={buttonClass}>Add goal</button>
        </form>
      </section>

      {removing && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4" onClick={() => setRemoving(null)}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-5 flex flex-col gap-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="font-semibold text-lg">Are you sure you want to delete this?</p>
              <p className="text-sm text-zinc-500 mt-1">The goal &quot;{removing.title}&quot; will be removed. Your workouts are not affected.</p>
            </div>
            <div className="flex gap-3">
              <button autoFocus className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 py-2.5 font-medium" onClick={() => setRemoving(null)}>
                Cancel
              </button>
              <button
                className="flex-1 rounded-xl bg-red-600 text-white py-2.5 font-semibold hover:bg-red-700"
                onClick={() => {
                  const id = removing.id;
                  setRemoving(null);
                  delGoal(id);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
