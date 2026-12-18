import type { Activity, Kind, LookupCategory } from "./types";

// Pastel fills: put dark text on them, and use ink() when a color is used for text so it stays readable.
export const COLORS: Record<string, string> = {
  orange: "#fbc4a0",
  red: "#f7b0b0",
  pink: "#f5b5d4",
  purple: "#cbbcf6",
  blue: "#aecdf7",
  teal: "#a5e0d8",
  green: "#b5e3bd",
  gold: "#f4dc98",
  coral: "#ffbfa8",
  rose: "#fbcdd8",
  orchid: "#e9bcef",
  periwinkle: "#c0c6f7",
  aqua: "#b3e9f5",
  sage: "#c6d6b8",
  lime: "#d9ee9c",
  yellow: "#fdf09c",
  tan: "#e2cbae",
  gray: "#d4d4d8",
};
export const DEFAULT_BY_KIND: Record<Kind, string> = { strength: "orange", cardio: "blue", other: "purple" };

export const hex = (name: string | undefined) => COLORS[name ?? ""] ?? COLORS.orange;
export const ink = (color: string) => `color-mix(in srgb, ${color} 55%, var(--ink-mix))`;
export const tint = (color: string) => `${color}40`;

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
