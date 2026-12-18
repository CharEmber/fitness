"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/clientApi";
import { COLORS, hex, tint } from "@/lib/colors";
import GoalLookups from "@/components/GoalLookups";
import type { Kind, LookupCategory } from "@/lib/types";
import { buttonClass, cardClass, inputClass, secondaryButtonClass } from "@/lib/ui";

const KIND_OPTIONS: { v: Kind; t: string }[] = [
  { v: "strength", t: "Counts as weights" },
  { v: "cardio", t: "Counts as cardio" },
  { v: "other", t: "Counts as other" },
];

export default function LookupsPage() {
  const [cats, setCats] = useState<LookupCategory[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<"workouts" | "goals">("workouts");
  const [newCat, setNewCat] = useState("");
  const [newKind, setNewKind] = useState<Kind>("strength");
  const [newItem, setNewItem] = useState<Record<number, string>>({});
  const [pendingDelete, setPendingDelete] = useState<{ type: "categories" | "items"; id: number; name: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setCats(await api<LookupCategory[]>("/api/lookups"));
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
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Lookups</h1>
        {tab === "workouts" && <p className="text-sm text-zinc-500">These are the buttons you tap on Today. Rename, remove or add your own. Old workouts keep their names.</p>}
      </div>
      <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800 p-1">
        {(["workouts", "goals"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-xl py-2.5 font-semibold capitalize ${tab === t ? "bg-white dark:bg-zinc-950 text-[var(--accent)] shadow-sm" : "text-zinc-500"}`}>
            {t}
          </button>
        ))}
      </div>
      {err && <p className="text-sm text-red-600">{err}</p>}

      {tab === "workouts" && cats.map((c) => (
        <section key={c.id} className="rounded-2xl border-2 overflow-hidden" style={{ borderColor: hex(c.color), background: tint(hex(c.color)) }}>
          <div className="flex gap-2 items-center p-3" style={{ background: hex(c.color) }}>
            <input defaultValue={c.name} key={c.name} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== c.name && run(() => api(`/api/lookups/categories/${c.id}`, { method: "PUT", body: JSON.stringify({ name: e.target.value, kind: c.kind }) }))} className={`${inputClass} !font-bold !text-lg`} />
            <button aria-label={`Delete category ${c.name}`} className="shrink-0 w-11 h-11 flex items-center justify-center rounded-xl bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 active:scale-95 hover:bg-red-50 dark:hover:bg-red-950" onClick={() => setPendingDelete({ type: "categories", id: c.id, name: c.name })}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg>
            </button>
          </div>
          <div className="p-3 flex flex-col gap-3">
          <div role="radiogroup" aria-label={`Color for ${c.name}`} className="flex gap-2 overflow-x-auto p-1.5 -m-1.5">
            {Object.entries(COLORS).map(([name, value]) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={c.color === name}
                aria-label={name}
                title={name}
                onClick={() => run(() => api(`/api/lookups/categories/${c.id}`, { method: "PUT", body: JSON.stringify({ name: c.name, kind: c.kind, color: name }) }))}
                className="shrink-0 w-8 h-8 rounded-full text-zinc-900 text-sm font-bold active:scale-95"
                style={{ background: value, boxShadow: c.color === name ? `0 0 0 2px #fff, 0 0 0 4px ${value}` : undefined }}
              >
                {c.color === name ? "✓" : ""}
              </button>
            ))}
          </div>
          <select value={c.kind} onChange={(e) => run(() => api(`/api/lookups/categories/${c.id}`, { method: "PUT", body: JSON.stringify({ name: c.name, kind: e.target.value }) }))} className={inputClass}>
            {KIND_OPTIONS.map((o) => (
              <option key={o.v} value={o.v}>
                {o.t}
              </option>
            ))}
          </select>

          <div className="flex flex-col gap-2">
            {c.items.map((i) => (
              <div key={i.id} className="flex gap-2 items-center">
                <input defaultValue={i.name} key={i.name} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== i.name && run(() => api(`/api/lookups/items/${i.id}`, { method: "PUT", body: JSON.stringify({ name: e.target.value }) }))} className={inputClass} />
                <button aria-label={`Delete ${i.name}`} className="shrink-0 w-11 h-11 flex items-center justify-center rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 active:scale-95 hover:bg-red-50 dark:hover:bg-red-950/40" onClick={() => setPendingDelete({ type: "items", id: i.id, name: i.name })}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" /></svg>
                </button>
              </div>
            ))}
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const name = (newItem[c.id] ?? "").trim();
                if (!name) return;
                setNewItem({ ...newItem, [c.id]: "" });
                run(() => api("/api/lookups", { method: "POST", body: JSON.stringify({ item: { category_id: c.id, name } }) }));
              }}
            >
              <input placeholder={`Add to ${c.name}…`} value={newItem[c.id] ?? ""} onChange={(e) => setNewItem({ ...newItem, [c.id]: e.target.value })} className={inputClass} />
              <button className={secondaryButtonClass}>Add</button>
            </form>
          </div>
          </div>
        </section>
      ))}

      {tab === "workouts" && (
      <form
        className={`${cardClass} !border-2 !border-dashed !border-zinc-400 dark:!border-zinc-600 flex flex-col gap-3`}
        onSubmit={(e) => {
          e.preventDefault();
          const name = newCat.trim();
          if (!name) return;
          setNewCat("");
          run(() => api("/api/lookups", { method: "POST", body: JSON.stringify({ category: { name, kind: newKind } }) }));
        }}
      >
        <span className="font-semibold">Add a category</span>
        <input placeholder="e.g. Classes, Sports, Rehab" value={newCat} onChange={(e) => setNewCat(e.target.value)} className={inputClass} />
        <select value={newKind} onChange={(e) => setNewKind(e.target.value as Kind)} className={inputClass}>
          {KIND_OPTIONS.map((o) => (
            <option key={o.v} value={o.v}>
              {o.t}
            </option>
          ))}
        </select>
        <button className={buttonClass}>Add category</button>
      </form>
      )}

      {tab === "goals" && <GoalLookups cats={cats} />}

      {pendingDelete && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4" onClick={() => setPendingDelete(null)}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-5 flex flex-col gap-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="font-semibold text-lg">Are you sure you want to delete this?</p>
              <p className="text-sm text-zinc-500 mt-1">
                {pendingDelete.type === "categories" ? `The "${pendingDelete.name}" category and all its buttons will be removed.` : `"${pendingDelete.name}" will be removed from the buttons.`} Workouts you already logged are not affected.
              </p>
            </div>
            <div className="flex gap-3">
              <button autoFocus className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 py-2.5 font-medium" onClick={() => setPendingDelete(null)}>
                Cancel
              </button>
              <button
                className="flex-1 rounded-xl bg-red-600 text-white py-2.5 font-semibold hover:bg-red-700"
                onClick={() => {
                  const p = pendingDelete;
                  setPendingDelete(null);
                  run(() => api(`/api/lookups/${p.type}/${p.id}`, { method: "DELETE" }));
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
