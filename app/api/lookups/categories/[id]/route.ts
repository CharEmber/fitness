import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { exec } from "@/lib/data/db";

type Ctx = { params: Promise<{ id: string }> };
const KINDS = new Set(["strength", "cardio", "other"]);

async function idOf(ctx: Ctx) {
  const n = Number((await ctx.params).id);
  if (!Number.isInteger(n) || n < 1) throw new Error("Invalid id.");
  return n;
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const id = await idOf(ctx);
    const b = (await request.json().catch(() => null)) as { name?: string; kind?: string } | null;
    const name = (b?.name ?? "").trim().slice(0, 60);
    if (!name) throw new Error("Give it a name.");
    if (!b?.kind || !KINDS.has(b.kind)) throw new Error("Invalid type.");
    await exec("UPDATE lookup_categories SET name = ?, kind = ? WHERE id = ?", name, b.kind, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const id = await idOf(ctx);
    await exec("DELETE FROM lookup_items WHERE category_id = ?", id);
    await exec("DELETE FROM lookup_categories WHERE id = ?", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to delete");
  }
}
