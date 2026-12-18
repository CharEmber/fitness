import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { personOf } from "@/lib/person";
import { exec } from "@/lib/data/db";

type Ctx = { params: Promise<{ id: string }> };

async function idOf(ctx: Ctx) {
  const n = Number((await ctx.params).id);
  if (!Number.isInteger(n) || n < 1) throw new Error("Invalid id.");
  return n;
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const id = await idOf(ctx);
    const b = (await request.json().catch(() => null)) as { name?: string } | null;
    const name = (b?.name ?? "").trim().slice(0, 60);
    if (!name) throw new Error("Give it a name.");
    await exec("UPDATE lookup_items SET name = ? WHERE id = ? AND category_id IN (SELECT id FROM lookup_categories WHERE person = ?)", name, id, who);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    await exec("DELETE FROM lookup_items WHERE id = ? AND category_id IN (SELECT id FROM lookup_categories WHERE person = ?)", await idOf(ctx), who);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to delete");
  }
}
