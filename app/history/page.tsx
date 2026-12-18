"use client";

import { useState } from "react";
import ActivityEditor, { toDraft } from "@/components/ActivityEditor";
import { liftText } from "@/lib/parseLift";
import { prettyDate, shortDate, todayStr, weekStart } from "@/lib/dates";
import { countDays, inWeek, sumMinutes } from "@/lib/stats";
import { cardClass } from "@/lib/ui";
import { useActivities } from "@/lib/useActivities";
import { colorFor, ink } from "@/lib/colors";
import { useLookups } from "@/lib/useLookups";

export default function HistoryPage() {
  const { acts, loading, error, reload } = useActivities(365);
  const lookups = useLookups();
  const [editing, setEditing] = useState<number | null>(null);

  if (error) return <p className="text-red-600">{error}</p>;

  const mondays = [...new Set(acts.map((a) => weekStart(a.date)))].sort().reverse();
  const thisMonday = weekStart(todayStr());

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">History</h1>
      {!loading && acts.length === 0 && <p className="text-zinc-500">Nothing logged yet. Head to Today and tap what you did.</p>}
      {mondays.map((m) => {
        const w = inWeek(acts, m);
        return (
          <section key={m} className="flex flex-col gap-2">
            <div className="flex justify-between items-baseline">
              <h2 className="font-semibold">{m === thisMonday ? "This week" : `Week of ${shortDate(m)}`}</h2>
              <span className="text-sm text-zinc-500">
                {countDays(w)} {countDays(w) === 1 ? "day" : "days"} · {sumMinutes(w)} min
              </span>
            </div>
            {w.map((a) => (
              <div key={a.id} className={`${cardClass} !border-l-8`} style={{ borderLeftColor: colorFor(lookups, a.kind, a.label) }}>
                {editing === a.id ? (
                  <ActivityEditor
                    draft={toDraft(a)}
                    history={acts}
                    onCancel={() => setEditing(null)}
                    onDone={() => {
                      setEditing(null);
                      reload();
                    }}
                  />
                ) : (
                  <div>
                    <div className="flex justify-between">
                      <span className="font-medium" style={{ color: ink(colorFor(lookups, a.kind, a.label)) }}>{a.label}</span>
                      <span className="text-sm text-zinc-500">{prettyDate(a.date)}</span>
                    </div>
                    <p className="text-sm text-zinc-500">
                      {[a.minutes && `${a.minutes} min`, a.distance_mi && `${a.distance_mi} mi`, a.effort && `effort ${a.effort}/5`].filter(Boolean).join(" · ")}
                    </p>
                    {a.lifts.map((l, i) => (
                      <p key={i} className="text-sm text-zinc-500">
                        {liftText(l)}
                      </p>
                    ))}
                    {a.notes && <p className="text-sm italic text-zinc-500">{a.notes}</p>}
                    <div className="flex justify-end mt-2">
                      <button aria-label={`Details for ${a.label} on ${prettyDate(a.date)}`} className="rounded-xl bg-[var(--accent)] text-white text-sm font-semibold px-4 py-2 active:scale-95 hover:brightness-90" onClick={() => setEditing(a.id)}>
                        + Details
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
