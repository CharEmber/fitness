import type { Activity, Kind, LookupCategory } from "./types";

// All dark enough to carry white text.
export const COLORS: Record<string, string> = {
  orange: "#ea580c",
  red: "#dc2626",
  pink: "#db2777",
  purple: "#7c3aed",
  blue: "#2563eb",
  teal: "#0f766e",
  green: "#15803d",
  gold: "#a16207",
};
export const DEFAULT_BY_KIND: Record<Kind, string> = { strength: "orange", cardio: "blue", other: "purple" };

export const hex = (name: string | undefined) => COLORS[name ?? ""] ?? COLORS.orange;
export const tint = (color: string) => `${color}14`;

// A workout takes the color of the category holding its name; names not in Lookups use the first category of that type.
export function colorFor(lookups: LookupCategory[], kind: Kind, label: string): string {
  const l = label.toLowerCase();
  const cat =
    lookups.find((c) => c.kind === kind && c.items.some((i) => i.name.toLowerCase() === l)) ?? lookups.find((c) => c.kind === kind);
  return hex(cat?.color ?? DEFAULT_BY_KIND[kind]);
}

// Background for a day's circle: solid for one color, split when you did different things.
export function dayFill(lookups: LookupCategory[], acts: Activity[]): string {
  const colors = [...new Set([...acts].reverse().map((a) => colorFor(lookups, a.kind, a.label)))];
  if (colors.length === 1) return colors[0];
  const step = 100 / colors.length;
  return `linear-gradient(135deg, ${colors.map((c, i) => `${c} ${i * step}% ${(i + 1) * step}%`).join(", ")})`;
}
