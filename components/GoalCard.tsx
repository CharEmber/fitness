"use client";

import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { shortDate, todayStr } from "@/lib/dates";
import { customMatch, customValue, goalProgress, inWeek, weeklySeries } from "@/lib/stats";
import type { Activity, Goal } from "@/lib/types";
import { colorFor, hex } from "@/lib/colors";
import { useLookups } from "@/lib/useLookups";
import { cardClass, tooltipProps } from "@/lib/ui";

const GRID = "#a1a1aa55";

// One card per goal: how you're doing now, plus a chart with the goal as a dashed line.
export default function GoalCard({ goal, acts }: { goal: Goal; acts: Activity[] }) {
  const today = todayStr();
  const lookups = useLookups();
  const kind = goal.kind === "weekly_cardio_minutes" || goal.kind === "cardio_distance" ? "cardio" : "strength";
  const item = goal.exercise?.startsWith("item:") ? goal.exercise.slice(5).toLowerCase() : null;
  const own = lookups.find((c) => `cat:${c.id}` === goal.exercise || c.items.some((i) => i.name.toLowerCase() === item));
  const color = own ? hex(own.color) : colorFor(lookups, kind, "");
  const pr = goalProgress(goal, acts, today, lookups);
  const weekly = goal.kind.startsWith("weekly");
  const custom = goal.kind === "weekly_times" || goal.kind === "weekly_minutes" ? customMatch(goal, lookups) : null;

  let data: { name: string; value: number }[];
  if (custom) {
    const mine = acts.filter(custom.matches);
    data = weeklySeries(acts, today, 12).map((w) => ({ name: shortDate(w.monday), value: customValue(goal, inWeek(mine, w.monday)) }));
  } else if (weekly) {
    data = weeklySeries(acts, today, 12).map((w) => ({ name: shortDate(w.monday), value: goal.kind === "weekly_workouts" ? w.days : w.cardioMin }));
  } else {
    const byDate = new Map<string, number>();
    const add = (date: string, v: number) => v > 0 && byDate.set(date, Math.max(byDate.get(date) ?? 0, v));
    for (const a of acts) {
      if (goal.kind === "cardio_distance") {
        if (a.kind === "cardio") add(a.date, a.distance_mi ?? 0);
      } else {
        for (const l of a.lifts) if (l.exercise.toLowerCase() === (goal.exercise ?? "").toLowerCase()) add(a.date, l.weight_lb ?? 0);
      }
    }
    data = [...byDate.entries()].sort().map(([date, value]) => ({ name: shortDate(date), value }));
  }

  const axes = (
    <>
      <CartesianGrid stroke={GRID} vertical={false} />
      <XAxis dataKey="name" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
      <YAxis width={32} tick={{ fontSize: 11 }} allowDecimals={false} domain={[0, (max: number) => Math.ceil(Math.max(max, goal.target))]} />
      <Tooltip {...tooltipProps} formatter={(v) => [`${v} ${pr.unit}`, ""]} separator="" labelFormatter={(l) => (weekly ? `Week of ${l}` : `${l}`)} />
      <ReferenceLine y={goal.target} stroke="#71717a" strokeDasharray="4 4" />
    </>
  );

  return (
    <section className={cardClass}>
      <h2 className="font-semibold">{pr.title}</h2>
      <p className="text-xs text-zinc-500">
        {Math.round(pr.current * 10) / 10} / {goal.target} {pr.unit} {weekly ? "this week" : "best so far"} · dashed line is your goal
      </p>
      <div className="h-2 rounded-full bg-zinc-200 dark:bg-zinc-800 mt-2 overflow-hidden">
        <div className="h-full" style={{ background: color, width: `${Math.min(100, (pr.current / goal.target) * 100)}%` }} />
      </div>
      {data.length === 0 ? (
        <p className="text-sm text-zinc-500 mt-3">Log this in a workout&apos;s details to see it charted.</p>
      ) : (
        <div className="h-44 mt-3">
          <ResponsiveContainer>
            {weekly ? (
              <BarChart data={data}>
                {axes}
                <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              <LineChart data={data}>
                {axes}
                <Line dataKey="value" stroke={color} strokeWidth={2} dot />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
