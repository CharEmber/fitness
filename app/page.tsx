"use client";

import { useEffect, useState } from "react";
import ActivityEditor, { toDraft } from "@/components/ActivityEditor";
import { api } from "@/lib/clientApi";
import { addDays, prettyDate, todayStr, weekStart, weekday, WEEKDAY_SHORT } from "@/lib/dates";
import { countDays, inWeek, sumMiles, sumMinutes, weekStreak } from "@/lib/stats";
import { CARDIO_LABELS, MINUTE_CHOICES, OTHER_LABELS, STRENGTH_LABELS, type Activity, type Goal, type Kind, type PlanDay } from "@/lib/types";
import { buttonClass, cardClass, chipClass, chipOnClass, inputClass } from "@/lib/ui";
import { liftText } from "@/lib/parseLift";
import { useActivities } from "@/lib/useActivities";

const GROUPS: { kind: Kind; title: string; labels: string[] }[] = [
  { kind: "strength", title: "Weights", labels: STRENGTH_LABELS },
  { kind: "cardio", title: "Cardio", labels: CARDIO_LABELS },
  { kind: "other", title: "Other", labels: OTHER_LABELS },
];

export default function TodayPage() {
  const { acts, loading, error, reload } = useActivities(120);
  const [plan, setPlan] = useState<PlanDay[]>([]);
  const [weeklyTarget, setWeeklyTarget] = useState(4);
  const [date, setDate] = useState(todayStr());
  const [editing, setEditing] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const today = todayStr();

  useEffect(() => {
    api<PlanDay[]>("/api/plan").then(setPlan).catch(() => {});
    api<Goal[]>("/api/goals")
      .then((g) => {
        const w = g.find((x) => x.kind === "weekly_workouts");
        if (w) setWeeklyTarget(w.target);
      })
      .catch(() => {});
  }, []);

  const planned = plan.find((p) => p.weekday === weekday(date));
  const dayActs = acts.filter((a) => a.date === date);
  const week = inWeek(acts, weekStart(today));
  const monday = weekStart(today);
  const dayBars = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const list = week.filter((x) => x.date === date);
    return { date, name: WEEKDAY_SHORT[(i + 1) % 7], minutes: sumMinutes(list), did: list.length > 0 };
  });
  const yMax = Math.max(30, Math.ceil(Math.max(...dayBars.map((d) => d.minutes)) / 30) * 30);

  async function log(kind: Kind, label: string) {
    setMsg(null);
    try {
      await api("/api/activities", { method: "POST", body: JSON.stringify({ date, kind, label }) });
      await reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Couldn't save.");
    }
  }

  async function remove(a: Activity) {
    setDeleting(null);
    try {
      await api(`/api/activities/${a.id}`, { method: "DELETE" });
      await reload();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Couldn't delete.");
    }
  }

  async function setMinutes(a: Activity, minutes: number | null) {
    await api(`/api/activities/${a.id}`, { method: "PUT", body: JSON.stringify({ ...a, minutes }) });
    await reload();
  }

  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold">{date === today ? "Today" : prettyDate(date)}</h1>
          <p className="text-sm text-zinc-500">{prettyDate(date)}</p>
        </div>
        <label className="text-xs text-zinc-500 flex flex-col items-end gap-1">
          Log a different day
          <input type="date" max={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className={`${inputClass} !w-auto !py-1 !text-sm`} />
        </label>
      </div>

      {/* Week strip */}
      <div className={cardClass}>
        <div className="flex justify-between">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(monday, i);
            const did = acts.some((a) => a.date === d);
            const isToday = d === today;
            return (
              <button key={d} onClick={() => d <= today && setDate(d)} className="flex flex-col items-center gap-1">
                <span className="text-xs text-zinc-500">{WEEKDAY_SHORT[(i + 1) % 7]}</span>
                <span className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold border-2 ${did ? "bg-orange-600 border-orange-600 text-white" : isToday ? "border-orange-600 text-orange-600" : "border-zinc-200 dark:border-zinc-800 text-zinc-400"} ${d === date ? "ring-2 ring-offset-2 ring-orange-400 dark:ring-offset-zinc-950" : ""}`}>
                  {did ? "✓" : new Date(d + "T12:00").getDate()}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-col gap-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium">
                {countDays(week)} of {weeklyTarget} active days
              </span>
              <span className="text-zinc-500">
                {weekStreak(acts, today, weeklyTarget) > 1 ? `${weekStreak(acts, today, weeklyTarget)} week streak` : countDays(week) >= weeklyTarget ? "Goal hit!" : `${weeklyTarget - countDays(week)} to go`}
              </span>
            </div>
            <div className="h-3 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
              <div className="h-full bg-orange-600 rounded-full transition-all" style={{ width: `${Math.min(100, (countDays(week) / weeklyTarget) * 100)}%` }} />
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { n: week.length, l: "workouts" },
              { n: week.filter((x) => x.kind === "strength").length, l: "weights" },
              { n: sumMinutes(week, "cardio"), l: "cardio min" },
              { n: Math.round(sumMiles(week) * 10) / 10, l: "miles" },
            ].map((t) => (
              <div key={t.l}>
                <p className="text-xl font-bold">{t.n}</p>
                <p className="text-xs text-zinc-500">{t.l}</p>
              </div>
            ))}
          </div>
          <div>
            <p className="text-xs text-zinc-500 mb-2">Minutes per day this week</p>
            <div className="flex gap-2">
              <div className="flex flex-col justify-between h-24 text-[10px] text-zinc-500 text-right w-6 shrink-0">
                <span>{yMax}</span>
                <span>{Math.round(yMax / 2)}</span>
                <span>0</span>
              </div>
              <div className="flex-1">
                <div className="flex items-end gap-2 h-24 border-l border-b border-zinc-300 dark:border-zinc-700 pl-2">
                  {dayBars.map((d) => (
                    <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full">
                      {d.minutes > 0 && <span className="text-[10px] text-zinc-500 mb-0.5">{d.minutes}</span>}
                      {d.did && <span className="w-5 h-5 mb-1 rounded-full bg-orange-600 text-white text-xs font-bold flex items-center justify-center">✓</span>}
                      <div className={`w-full rounded-t ${d.date === today ? "bg-orange-600" : "bg-orange-400 dark:bg-orange-800"}`} style={{ height: `${(d.minutes / yMax) * 80}%`, minHeight: d.did ? 6 : 2, opacity: d.did ? 1 : 0.25 }} />
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 pl-2 mt-1">
                  {dayBars.map((d) => (
                    <span key={d.date} className={`flex-1 text-center text-[11px] ${d.date === today ? "font-bold text-orange-600" : "text-zinc-500"}`}>
                      {d.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* One-tap plan */}
      {planned && planned.kind !== "rest" && dayActs.length === 0 && (
        <button className={`${buttonClass} !py-4 !text-lg`} onClick={() => log(planned.kind as Kind, planned.label)}>
          ✓ I did {planned.label}
        </button>
      )}
      {planned?.kind === "rest" && dayActs.length === 0 && <p className="text-sm text-zinc-500">Planned: rest day. Did something anyway? Tap below.</p>}

      {/* Logged for this day */}
      {dayActs.map((a) => (
        <div key={a.id} className={cardClass}>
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
            <div className="flex flex-col gap-3">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-semibold text-lg">✓ {a.label}</p>
                  <p className="text-sm text-zinc-500">
                    {[a.minutes && `${a.minutes} min`, a.distance_mi && `${a.distance_mi} mi`, a.effort && `effort ${a.effort}/5`].filter(Boolean).join(" · ") || "Logged"}
                  </p>
                  {a.lifts.map((l, i) => (
                    <p key={i} className="text-sm text-zinc-500">
                      {liftText(l)}
                    </p>
                  ))}
                </div>
                <div className="flex flex-col gap-2 shrink-0">
                  <button className="rounded-xl bg-orange-600 text-white text-sm font-semibold px-4 py-2 active:scale-95 hover:bg-orange-700" onClick={() => setEditing(a.id)}>
                    + Details
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button aria-label={`Delete ${a.label}`} title="Delete" className="shrink-0 w-10 h-10 flex items-center justify-center rounded-xl border border-red-300 dark:border-red-900 text-red-600 dark:text-red-400 active:scale-95 hover:bg-red-50 dark:hover:bg-red-950/40" onClick={() => setDeleting(a)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6" />
                  </svg>
                </button>
                {!a.minutes && (
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="text-xs text-zinc-500">How long?</span>
                    {MINUTE_CHOICES.map((m) => (
                      <button key={m} className={chipClass} onClick={() => setMinutes(a, m)}>
                        {m}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Quick log */}
      <div className="flex flex-col gap-4">
        <h2 className="font-semibold">{dayActs.length ? "Add another" : "Or tap what you did"}</h2>
        {GROUPS.map((g) => (
          <div key={g.kind} className="flex flex-col gap-2">
            <span className="text-xs uppercase tracking-wide text-zinc-500">{g.title}</span>
            <div className="flex flex-wrap gap-2">
              {g.labels.map((l) => (
                <button key={l} className={chipClass} onClick={() => log(g.kind, l)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        ))}
        {msg && <p className="text-sm text-red-600">{msg}</p>}
      </div>
      {deleting && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4" onClick={() => setDeleting(null)}>
          <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 p-5 flex flex-col gap-4 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div>
              <p className="font-semibold text-lg">Are you sure you want to delete this?</p>
              <p className="text-sm text-zinc-500 mt-1">{deleting.label} on {prettyDate(deleting.date)} will be removed.</p>
            </div>
            <div className="flex gap-3">
              <button autoFocus className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 py-2.5 font-medium active:scale-95" onClick={() => setDeleting(null)}>
                Cancel
              </button>
              <button className="flex-1 rounded-xl bg-red-600 text-white py-2.5 font-semibold active:scale-95 hover:bg-red-700" onClick={() => remove(deleting)}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {loading && <p className="text-sm text-zinc-500">Loading…</p>}
    </div>
  );
}
