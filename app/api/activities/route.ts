import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { personOf } from "@/lib/person";
import { createActivity, listActivities, parseActivity } from "@/lib/data/activities";

export async function GET(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const p = request.nextUrl.searchParams;
    const from = p.get("from") ?? "0000-01-01";
    const to = p.get("to") ?? "9999-12-31";
    return NextResponse.json(await listActivities(who, from, to));
  } catch (err) {
    return errorResponse(err, "Failed to load");
  }
}

export async function POST(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const input = parseActivity(await request.json().catch(() => null));
    const id = await createActivity(who, input);
    return NextResponse.json({ id }, { status: 201 });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}
