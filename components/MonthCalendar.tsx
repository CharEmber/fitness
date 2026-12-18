"use client";

import { useState } from "react";
import { toDateStr, todayStr } from "@/lib/dates";
import { colorFor, dayFill, ink } from "@/lib/colors";
import { useLookups } from "@/lib/useLookups";
import type { Activity } from "@/lib/types";
import { cardClass } from "@/lib/ui";

const HEADS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Full-month view: a check, in the category color, on every day you worked out. Weeks start Monday. Tap a day to see what you did.
export default function MonthCalendar({ acts }: { acts: Activity[] }) {
  const today = todayStr();
  const lookups = useLookups();
  const [ty, tm] = today.split("-").map(Number);
  const [view, setView] = useState({ y: ty, m: tm - 1 });
  const [picked, setPicked] = useState<string | null>(null);

  const first = new Date(view.y, view.m, 1, 12);
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDateStr(new Date(view.y, view.m, i + 1, 12))),
  ];

  const byDate = new Map<string, Activity[]>();
  for (const a of acts) byDate.set(a.date, [...(byDate.get(a.date) ?? []), a]);
  const monthPrefix = `${view.y}-${String(view.m + 1).padStart(2, "0")}`;
  const monthDays = [...byDate.keys()].filter((d) => d.startsWith(monthPrefix)).length;
  const atCurrent = view.y === ty && view.m === tm - 1;

  function shift(n: number) {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
    setPicked(null);
  }

  const pickedActs = picked ? (byDate.get(picked) ?? []) : [];

  return (
    <section className={cardClass}>
      <div className="flex items-center justify-between mb-3">
        <button aria-label="Previous month" className="w-10 h-10 rounded-xl border border-zinc-300 dark:border-zinc-700 text-lg active:scale-95" onClick={() => shift(-1)}>
          ‹
        </button>
        <div className="text-center">
          <h2 className="font-semibold">{first.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2>
          <p className="text-xs text-zinc-500">
            {monthDays} {monthDays === 1 ? "day" : "days"} worked out
          </p>
        </div>
        <button aria-label="Next month" disabled={atCurrent} className="w-10 h-10 rounded-xl border border-zinc-300 dark:border-zinc-700 text-lg active:scale-95 disabled:opacity-30" onClick={() => shift(1)}>
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-2 text-center">
        {HEADS.map((h) => (
          <span key={h} className="text-xs text-zinc-500">
            {h}
          </span>
        ))}
        {cells.map((d, i) => {
          if (!d) return <span key={`b${i}`} />;
          const did = byDate.has(d);
          const future = d > today;
          const isToday = d === today;
          return (
            <button key={d} disabled={future} onClick={() => setPicked(picked === d ? null : d)} className="flex justify-center disabled:cursor-default">
              <span
                style={did ? { background: dayFill(lookups, byDate.get(d)!) } : undefined}
                className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold border-2 ${
                  did ? "border-transparent text-zinc-900" : isToday ? "border-[var(--accent)] text-[var(--accent)]" : future ? "border-transparent text-zinc-300 dark:text-zinc-600" : "border-zinc-200 dark:border-zinc-800 text-zinc-400"
                } ${picked === d ? "ring-2 ring-offset-2 ring-[var(--accent)] dark:ring-offset-zinc-950" : ""}`}
              >
                {did ? "✓" : Number(d.slice(8))}
              </span>
            </button>
          );
        })}
      </div>

      {picked && (
        <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-800 text-sm">
          <p className="font-medium mb-1">{new Date(picked + "T12:00").toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
          {pickedActs.length === 0 ? (
            <p className="text-zinc-500">Nothing logged.</p>
          ) : (
            pickedActs.map((a) => (
              <p key={a.id} className="font-medium" style={{ color: ink(colorFor(lookups, a.kind, a.label)) }}>
                ✓ {a.label}
                {a.minutes ? ` · ${a.minutes} min` : ""}
                {a.distance_mi ? ` · ${a.distance_mi} mi` : ""}
              </p>
            ))
          )}
        </div>
      )}
    </section>
  );
}
