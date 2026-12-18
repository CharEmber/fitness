import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { personOf } from "@/lib/person";
import { deleteActivity, parseActivity, updateActivity } from "@/lib/data/activities";

type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx): Promise<number> {
  const n = Number((await ctx.params).id);
  if (!Number.isInteger(n) || n < 1) throw new Error("Invalid id.");
  return n;
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const id = await idOf(ctx);
    const ok = await updateActivity(who, id, parseActivity(await request.json().catch(() => null)));
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found." }, { status: 404 });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const ok = await deleteActivity(who, await idOf(ctx));
    return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found." }, { status: 404 });
  } catch (err) {
    return errorResponse(err, "Failed to delete");
  }
}
