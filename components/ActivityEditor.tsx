"use client";

import { useState } from "react";
import { api } from "@/lib/clientApi";
import { prettyDate } from "@/lib/dates";
import { liftText, parseLift } from "@/lib/parseLift";
import { MINUTE_CHOICES, type Activity, type Kind, type Lift } from "@/lib/types";
import { buttonClass, chipClass, chipOnClass, dangerLinkClass, inputClass, secondaryButtonClass } from "@/lib/ui";

export interface Draft {
  id?: number;
  date: string;
  kind: Kind;
  label: string;
  minutes: number | null;
  distance_mi: number | null;
  effort: number | null;
  notes: string | null;
  lifts: Lift[];
}

export const toDraft = (a: Activity): Draft => ({ ...a, lifts: a.lifts.map((l) => ({ ...l })) });

// Edit form for one logged activity. Everything but the date and what you did is optional.
export default function ActivityEditor({
  draft,
  history,
  onDone,
  onCancel,
}: {
  draft: Draft;
  history: Activity[];
  onDone: () => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<Draft>(draft);
  const [liftInput, setLiftInput] = useState("");
  const [weightInput, setWeightInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const known = new Map<string, Lift>(); // most recent entry per exercise (history is newest first)
  for (const a of history) for (const l of a.lifts) if (!known.has(l.exercise.toLowerCase())) known.set(l.exercise.toLowerCase(), l);
  const typedName = liftInput.trim().replace(/\s+\d.*$/, "").toLowerCase();
  const last = known.get(typedName);

  // The weight box, when filled, wins over a weight typed in the line.
  function typedLift(): Lift | null {
    const l = parseLift(liftInput);
    return l && weightInput ? { ...l, weight_lb: Number(weightInput) } : l;
  }

  function addLift() {
    const l = typedLift();
    if (!l) {
      return;
    }
    setError(null);
    setD({ ...d, lifts: [...d.lifts, l] });
    setLiftInput("");
    setWeightInput("");
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      let lifts = d.lifts;
      if (liftInput.trim()) {
        const l = typedLift();
        if (l) lifts = [...lifts, l];
      }
      const body = JSON.stringify({ ...d, lifts });
      if (d.id) await api(`/api/activities/${d.id}`, { method: "PUT", body });
      else await api("/api/activities", { method: "POST", body });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setConfirming(false);
    try {
      await api(`/api/activities/${d.id}`, { method: "DELETE" });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete.");
    }
  }

  const num = (v: string) => (v === "" ? null : Number(v));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm">
          Date
          <input type="date" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} className={inputClass} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          What
          <input value={d.label} onChange={(e) => setD({ ...d, label: e.target.value })} className={inputClass} />
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm">Minutes</span>
        <div className="flex flex-wrap gap-2">
          {MINUTE_CHOICES.map((m) => (
            <button key={m} type="button" className={`${chipClass} ${d.minutes === m ? chipOnClass : ""}`} onClick={() => setD({ ...d, minutes: d.minutes === m ? null : m })}>
              {m}
            </button>
          ))}
          <input type="number" inputMode="numeric" min={1} placeholder="other" value={d.minutes && !MINUTE_CHOICES.includes(d.minutes) ? d.minutes : ""} onChange={(e) => setD({ ...d, minutes: num(e.target.value) })} className={`${inputClass} !w-24 !py-1.5`} />
        </div>
      </div>

      {d.kind === "cardio" && (
        <label className="flex flex-col gap-1 text-sm">
          Distance (miles)
          <input type="number" inputMode="decimal" step="0.01" min={0} value={d.distance_mi ?? ""} onChange={(e) => setD({ ...d, distance_mi: num(e.target.value) })} className={`${inputClass} !w-32`} />
        </label>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm">How hard did it feel?</span>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className={`${chipClass} !px-0 w-11 ${d.effort === n ? chipOnClass : ""}`} onClick={() => setD({ ...d, effort: d.effort === n ? null : n })}>
              {n}
            </button>
          ))}
          <span className="text-xs text-zinc-500 self-center">1 easy · 5 max</span>
        </div>
      </div>

      {d.kind === "strength" && (
        <div className="flex flex-col gap-2">
          <span className="text-sm">Exercises (optional)</span>
          {d.lifts.map((l, i) => (
            <div key={i} className="flex items-center gap-2 text-sm border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-2">
              <span className="flex-1 min-w-0 break-words">{liftText({ ...l, weight_lb: null })}</span>
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min={0}
                aria-label={`Weight for ${l.exercise} in pounds`}
                placeholder="weight"
                value={l.weight_lb ?? ""}
                onChange={(e) => setD({ ...d, lifts: d.lifts.map((x, j) => (j === i ? { ...x, weight_lb: num(e.target.value) } : x)) })}
                className={`${inputClass} !w-20 !py-1`}
              />
              <span className="text-zinc-500">lb</span>
              <button type="button" className={dangerLinkClass} onClick={() => setD({ ...d, lifts: d.lifts.filter((_, j) => j !== i) })}>
                remove
              </button>
            </div>
          ))}
          <div className="flex gap-2">
            <input
              list="known-exercises"
              value={liftInput}
              onChange={(e) => setLiftInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addLift();
                }
              }}
              placeholder="biceps"
              className={inputClass}
            />
            <input type="number" inputMode="decimal" step="any" min={0} aria-label="Weight in pounds" placeholder="lb" value={weightInput} onChange={(e) => setWeightInput(e.target.value)} className={`${inputClass} !w-20`} />
            <button type="button" className={secondaryButtonClass} onClick={addLift}>
              Add
            </button>
          </div>
          <datalist id="known-exercises">
            {[...known.values()].map((l) => (
              <option key={l.exercise} value={l.exercise} />
            ))}
          </datalist>
          {last && <p className="text-xs text-zinc-500">Last time: {liftText(last)}</p>}
          <p className="text-xs text-zinc-500">Weight is optional. For sets and reps, type them after the name, like "biceps 3x10".</p>
        </div>
      )}

      <label className="flex flex-col gap-1 text-sm">
        Notes
        <input value={d.notes ?? ""} onChange={(e) => setD({ ...d, notes: e.target.value || null })} className={inputClass} />
      </label>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div className="flex items-center gap-3">
        <button type="button" disabled={busy} className={buttonClass} onClick={save}>
          Save
        </button>
        <button type="button" className={secondaryButtonClass} onClick={onCancel}>
          Cancel
        </button>
        {d.id && (
          <button type="button" className={`${dangerLinkClass} ml-auto`} onClick={() => setConfirming(true)}>
            Delete
          </button>
        )}
      </div>

      {confirming && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirming(false)}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-5 flex flex-col gap-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="font-semibold text-lg">Are you sure you want to delete this?</p>
              <p className="text-sm text-zinc-500 mt-1">
                {draft.label} on {prettyDate(draft.date)} will be removed.
              </p>
            </div>
            <div className="flex gap-3">
              <button type="button" autoFocus className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 py-2.5 font-medium active:scale-95" onClick={() => setConfirming(false)}>
                Cancel
              </button>
              <button type="button" className="flex-1 rounded-xl bg-red-600 text-white py-2.5 font-semibold active:scale-95 hover:bg-red-700" onClick={remove}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
