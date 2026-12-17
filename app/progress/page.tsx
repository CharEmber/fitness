"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { addDays, shortDate, todayStr, weekStart } from "@/lib/dates";
import { weeklySeries } from "@/lib/stats";
import { cardClass, inputClass, tooltipProps } from "@/lib/ui";
import { useActivities } from "@/lib/useActivities";

const ORANGE = "#ea580c";
const GRID = "#a1a1aa55";

function ChartCard({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className={cardClass}>
      <h2 className="font-semibold">{title}</h2>
      {sub && <p className="text-xs text-zinc-500 mb-2">{sub}</p>}
      <div className="h-48 mt-2">{children}</div>
    </section>
  );
}

export default function ProgressPage() {
  const { acts, loading, error } = useActivities(400);
  const today = todayStr();
  const weeks = useMemo(() => weeklySeries(acts, today, 12).map((w) => ({ ...w, name: shortDate(w.monday) })), [acts, today]);

  const exercises = useMemo(() => [...new Set(acts.flatMap((a) => a.lifts.map((l) => l.exercise)))].sort(), [acts]);
  const [picked, setPicked] = useState<string>("");
  const exercise = picked || exercises[0] || "";
  const liftSeries = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const a of acts) for (const l of a.lifts) if (l.exercise === exercise) byDate.set(a.date, Math.max(byDate.get(a.date) ?? 0, l.weight_lb ?? 0));
    return [...byDate.entries()].sort().map(([date, weight]) => ({ date, name: shortDate(date), weight }));
  }, [acts, exercise]);

  const bests = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of acts) for (const l of a.lifts) m.set(l.exercise, Math.max(m.get(l.exercise) ?? 0, l.weight_lb ?? 0));
    const longest = Math.max(0, ...acts.filter((a) => a.kind === "cardio").map((a) => a.distance_mi ?? 0));
    const longestMin = Math.max(0, ...acts.filter((a) => a.kind === "cardio").map((a) => a.minutes ?? 0));
    return { lifts: [...m.entries()].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]), longest, longestMin };
  }, [acts]);

  // Heatmap: last 12 weeks, Monday-first columns.
  const first = addDays(weekStart(today), -77);
  const doneDays = new Set(acts.map((a) => a.date));

  if (error) return <p className="text-red-600">{error}</p>;
  if (!loading && acts.length === 0) return <p className="text-zinc-500">Log a few workouts and your progress will show up here.</p>;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Progress</h1>

      <section className={cardClass}>
        <h2 className="font-semibold mb-3">Last 12 weeks</h2>
        <div className="flex gap-1 justify-center">
          {Array.from({ length: 12 }, (_, w) => (
            <div key={w} className="flex flex-col gap-1">
              {Array.from({ length: 7 }, (_, d) => {
                const day = addDays(first, w * 7 + d);
                const future = day > today;
                return <div key={d} title={day} className={`w-5 h-5 sm:w-6 sm:h-6 rounded ${future ? "opacity-0" : doneDays.has(day) ? "bg-orange-600" : "bg-zinc-200 dark:bg-zinc-800"}`} />;
              })}
            </div>
          ))}
        </div>
      </section>

      <ChartCard title="Active days per week">
        <ResponsiveContainer>
          <BarChart data={weeks}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis allowDecimals={false} width={28} tick={{ fontSize: 11 }} />
            <Tooltip {...tooltipProps} formatter={(v) => [`${v}`, "days"]} labelFormatter={(l) => `Week of ${l}`} />
            <Bar dataKey="days" fill={ORANGE} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Cardio minutes per week" sub="Building this up steadily is the best way to improve endurance.">
        <ResponsiveContainer>
          <BarChart data={weeks}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis width={32} tick={{ fontSize: 11 }} />
            <Tooltip {...tooltipProps} formatter={(v) => [`${v}`, "min"]} labelFormatter={(l) => `Week of ${l}`} />
            <Bar dataKey="cardioMin" fill="#0891b2" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {weeks.some((w) => w.miles > 0) && (
        <ChartCard title="Cardio miles per week">
          <ResponsiveContainer>
            <LineChart data={weeks}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
              <YAxis width={32} tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipProps} formatter={(v) => [`${v}`, "mi"]} labelFormatter={(l) => `Week of ${l}`} />
              <Line dataKey="miles" stroke="#0891b2" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {exercises.length > 0 && (
        <section className={cardClass}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Strength</h2>
            <select value={exercise} onChange={(e) => setPicked(e.target.value)} className={`${inputClass} !w-auto`}>
              {exercises.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
          <div className="h-48 mt-3">
            <ResponsiveContainer>
              <LineChart data={liftSeries}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                <YAxis width={36} tick={{ fontSize: 11 }} domain={["dataMin - 5", "dataMax + 5"]} />
                <Tooltip {...tooltipProps} formatter={(v) => [`${v} lb`, "top weight"]} />
                <Line dataKey="weight" stroke={ORANGE} strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      <section className={cardClass}>
        <h2 className="font-semibold mb-2">Personal bests</h2>
        <ul className="text-sm flex flex-col gap-1">
          {bests.lifts.map(([name, w]) => (
            <li key={name} className="flex justify-between">
              <span>{name}</span>
              <span className="font-medium">{w} lb</span>
            </li>
          ))}
          {bests.longest > 0 && (
            <li className="flex justify-between">
              <span>Longest cardio distance</span>
              <span className="font-medium">{bests.longest} mi</span>
            </li>
          )}
          {bests.longestMin > 0 && (
            <li className="flex justify-between">
              <span>Longest cardio session</span>
              <span className="font-medium">{bests.longestMin} min</span>
            </li>
          )}
          {bests.lifts.length === 0 && bests.longest === 0 && bests.longestMin === 0 && <li className="text-zinc-500">Add weights or distance to a workout to see bests.</li>}
        </ul>
      </section>
    </div>
  );
}
