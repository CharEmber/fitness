"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/clientApi";
import { todayStr } from "@/lib/dates";
import { goalProgress } from "@/lib/stats";
import type { Goal, GoalKind, LookupCategory } from "@/lib/types";
import { buttonClass, cardClass, inputClass } from "@/lib/ui";

// Goals you make yourself from any category or button. They show up on Plan and Progress.
export default function GoalLookups({ cats }: { cats: LookupCategory[] }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [what, setWhat] = useState("");
  const [kind, setKind] = useState<GoalKind>("weekly_times");
  const [target, setTarget] = useState("");
  const [pending, setPending] = useState<{ id: number; title: string } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setGoals(await api<Goal[]>("/api/goals"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't load.");
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function run(fn: () => Promise<unknown>) {
    setErr(null);
    try {
      await fn();
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't save.");
    }
  }

  return (
    <section className={`${cardClass} !border-2 flex flex-col gap-3`}>
      <div>
        <h2 className="font-bold text-lg">Goals</h2>
        <p className="text-sm text-zinc-500">Counted automatically from what you log. They show on Plan and Progress.</p>
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}
      {goals.map((g) => {
        const { title } = goalProgress(g, [], todayStr(), cats);
        return (
          <div key={g.id} className="flex items-center gap-2">
            <p className="flex-1 font-medium">{title}</p>
            <button aria-label={`Delete goal ${title}`} className="shrink-0 w-11 h-11 flex items-center justify-center rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 active:scale-95 hover:bg-red-50 dark:hover:bg-red-950/40" onClick={() => setPending({ id: g.id, title })}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg>
            </button>
          </div>
        );
      })}

      <form
        className="flex flex-col gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            await api("/api/goals", { method: "POST", body: JSON.stringify({ kind, target: Number(target), exercise: what }) });
            setTarget("");
            setWhat("");
          });
        }}
      >
        <span className="text-sm font-medium">Add a goal</span>
        <select required aria-label="What counts" value={what} onChange={(e) => setWhat(e.target.value)} className={inputClass}>
          <option value="">What is the goal for?</option>
          {cats.map((c) => (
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
        <div className="flex gap-2">
          <input required type="number" inputMode="numeric" min={1} placeholder="How many" value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass} />
          <select aria-label="Times or minutes" value={kind} onChange={(e) => setKind(e.target.value as GoalKind)} className={inputClass}>
            <option value="weekly_times">times a week</option>
            <option value="weekly_minutes">minutes a week</option>
          </select>
        </div>
        <button className={buttonClass}>Add goal</button>
      </form>

      {pending && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4" onClick={() => setPending(null)}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-5 flex flex-col gap-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="font-semibold text-lg">Are you sure you want to delete this?</p>
              <p className="text-sm text-zinc-500 mt-1">The goal &quot;{pending.title}&quot; will be removed. Your workouts are not affected.</p>
            </div>
            <div className="flex gap-3">
              <button autoFocus className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 py-2.5 font-medium" onClick={() => setPending(null)}>
                Cancel
              </button>
              <button
                className="flex-1 rounded-xl bg-red-600 text-white py-2.5 font-semibold hover:bg-red-700"
                onClick={() => {
                  const id = pending.id;
                  setPending(null);
                  run(() => api(`/api/goals/${id}`, { method: "DELETE" }));
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
