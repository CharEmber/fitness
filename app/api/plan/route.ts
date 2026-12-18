import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { personOf } from "@/lib/person";
import { batch, query } from "@/lib/data/db";

const KINDS = new Set(["strength", "cardio", "other", "rest"]);

export async function GET(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    return NextResponse.json(await query("SELECT weekday, kind, label FROM plan WHERE person = ? ORDER BY weekday", who));
  } catch (err) {
    return errorResponse(err, "Failed to load");
  }
}

export async function PUT(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const body = (await request.json().catch(() => null)) as { weekday?: number; kind?: string; label?: string } | null;
    const weekday = Number(body?.weekday);
    const label = (body?.label ?? "").trim().slice(0, 60);
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) throw new Error("Invalid day.");
    if (!body?.kind || !KINDS.has(body.kind)) throw new Error("Invalid kind.");
    if (!label) throw new Error("Give it a name.");
    await batch([{ sql: "UPDATE plan SET kind = ?, label = ? WHERE person = ? AND weekday = ?", params: [body.kind, label, who, weekday] }]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}
