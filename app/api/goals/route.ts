import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { personOf } from "@/lib/person";
import { insert, query } from "@/lib/data/db";

const KINDS = new Set(["weekly_workouts", "weekly_cardio_minutes", "lift_weight", "cardio_distance", "weekly_times", "weekly_minutes"]);

export async function GET(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    return NextResponse.json(await query("SELECT id, kind, target, exercise FROM goals WHERE person = ? ORDER BY id", who));
  } catch (err) {
    return errorResponse(err, "Failed to load");
  }
}

export async function POST(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const b = (await request.json().catch(() => null)) as { kind?: string; target?: number; exercise?: string } | null;
    if (!b?.kind || !KINDS.has(b.kind)) throw new Error("Invalid goal.");
    const target = Number(b.target);
    if (!Number.isFinite(target) || target <= 0 || target > 100000) throw new Error("Invalid target.");
    const custom = b.kind === "weekly_times" || b.kind === "weekly_minutes";
    const exercise = b.kind === "lift_weight" || custom ? (b.exercise ?? "").trim().slice(0, 80) : null;
    if (custom && !/^(cat:\d+|item:.+)$/.test(exercise ?? "")) throw new Error("Pick what counts.");
    if (b.kind === "lift_weight" && !exercise) throw new Error("Which exercise?");
    const id = await insert("INSERT INTO goals (kind, target, exercise, created_at, person) VALUES (?, ?, ?, ?, ?)", b.kind, target, exercise, Date.now(), who);
    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}
