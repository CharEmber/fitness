import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { insert, query } from "@/lib/data/db";

const KINDS = new Set(["weekly_workouts", "weekly_cardio_minutes", "lift_weight", "cardio_distance"]);

export async function GET(request: NextRequest) {
  try {
    await authorizeRequest(request);
    return NextResponse.json(await query("SELECT id, kind, target, exercise FROM goals ORDER BY id"));
  } catch (err) {
    return errorResponse(err, "Failed to load");
  }
}

export async function POST(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const b = (await request.json().catch(() => null)) as { kind?: string; target?: number; exercise?: string } | null;
    if (!b?.kind || !KINDS.has(b.kind)) throw new Error("Invalid goal.");
    const target = Number(b.target);
    if (!Number.isFinite(target) || target <= 0 || target > 100000) throw new Error("Invalid target.");
    const exercise = b.kind === "lift_weight" ? (b.exercise ?? "").trim().slice(0, 80) : null;
    if (b.kind === "lift_weight" && !exercise) throw new Error("Which exercise?");
    const id = await insert("INSERT INTO goals (kind, target, exercise, created_at) VALUES (?, ?, ?, ?)", b.kind, target, exercise, Date.now());
    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}
