"use client";

import { useState } from "react";
import ActivityEditor, { toDraft } from "@/components/ActivityEditor";
import { liftText } from "@/lib/parseLift";
import { prettyDate, shortDate, todayStr, weekStart } from "@/lib/dates";
import { countDays, inWeek, sumMinutes } from "@/lib/stats";
import { cardClass } from "@/lib/ui";
import { useActivities } from "@/lib/useActivities";

export default function HistoryPage() {
  const { acts, loading, error, reload } = useActivities(365);
  const [editing, setEditing] = useState<number | null>(null);

  if (error) return <p className="text-red-600">{error}</p>;

  const mondays = [...new Set(acts.map((a) => weekStart(a.date)))].sort().reverse();
  const thisMonday = weekStart(todayStr());

  return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">History</h1>
      {!loading && acts.length === 0 && <p className="text-zinc-500">Nothing logged yet. Head to Today and tap what you did.</p>}
      {mondays.map((m) => {
        const w = inWeek(acts, m);
        return (
          <section key={m} className="flex flex-col gap-1">
            <div className="flex justify-between items-baseline">
              <h2 className="font-semibold text-sm">{m === thisMonday ? "This week" : `Week of ${shortDate(m)}`}</h2>
              <span className="text-xs text-zinc-500">
                {countDays(w)} {countDays(w) === 1 ? "day" : "days"} · {sumMinutes(w)} min
              </span>
            </div>
            <div className={`${cardClass} !p-0 divide-y divide-zinc-200 dark:divide-zinc-800`}>
              {w.map((a) => {
                const extra = [a.minutes && `${a.minutes} min`, a.distance_mi && `${a.distance_mi} mi`, a.effort && `effort ${a.effort}/5`, ...a.lifts.map(liftText), a.notes].filter(Boolean).join(" · ");
                return editing === a.id ? (
                  <div key={a.id} className="p-3">
                    <ActivityEditor
                      draft={toDraft(a)}
                      history={acts}
                      onCancel={() => setEditing(null)}
                      onDone={() => {
                        setEditing(null);
                        reload();
                      }}
                    />
                  </div>
                ) : (
                  <div key={a.id} className="flex items-center gap-3 px-3 py-1.5">
                    <span className="w-14 shrink-0 text-xs text-zinc-500">{prettyDate(a.date).replace(/,? [A-Z][a-z]{2} /, " ")}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.label}</p>
                      {extra && <p className="text-xs text-zinc-500 truncate">{extra}</p>}
                    </div>
                    <button aria-label={`Details for ${a.label} on ${prettyDate(a.date)}`} className="shrink-0 rounded-lg border border-[var(--accent)] text-[var(--accent)] text-xs font-semibold px-2.5 py-1.5 active:scale-95" onClick={() => setEditing(a.id)}>
                      Details
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
