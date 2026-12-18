export type Kind = "strength" | "cardio" | "other";
export type PlanKind = Kind | "rest";

export interface Lift {
  id?: number;
  exercise: string;
  sets: number;
  reps: number;
  weight_lb: number | null;
}

export interface Activity {
  id: number;
  date: string;
  kind: Kind;
  label: string;
  minutes: number | null;
  distance_mi: number | null;
  effort: number | null;
  notes: string | null;
  lifts: Lift[];
}

export interface PlanDay {
  weekday: number;
  kind: PlanKind;
  label: string;
}

export type GoalKind = "weekly_workouts" | "weekly_cardio_minutes" | "lift_weight" | "cardio_distance" | "weekly_times" | "weekly_minutes";

export interface Goal {
  id: number;
  kind: GoalKind;
  target: number;
  exercise: string | null;
}

export const STRENGTH_LABELS = ["Push", "Pull", "Legs", "Upper", "Lower", "Full body", "Core"];
export const CARDIO_LABELS = ["Run", "Walk", "Incline walk", "Bike", "Row", "Elliptical", "Stairs", "Swim", "Intervals"];
export const OTHER_LABELS = ["Mobility", "Knee rehab", "Class", "Sport", "Yoga"];
export const MINUTE_CHOICES = [15, 20, 30, 45, 60];

export interface LookupCategory {
  id: number;
  name: string;
  kind: Kind;
  color: string;
  items: { id: number; name: string }[];
}
