import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { COLORS } from "@/lib/colors";
import { personOf } from "@/lib/person";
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
    const who = personOf(request);
    const id = await idOf(ctx);
    const b = (await request.json().catch(() => null)) as { name?: string; kind?: string; color?: string } | null;
    const name = (b?.name ?? "").trim().slice(0, 60);
    if (!name) throw new Error("Give it a name.");
    if (!b?.kind || !KINDS.has(b.kind)) throw new Error("Invalid type.");
    if (b.color !== undefined && !Object.hasOwn(COLORS, b.color)) throw new Error("Invalid color.");
    await exec("UPDATE lookup_categories SET name = ?, kind = ?, color = COALESCE(?, color) WHERE id = ? AND person = ?", name, b.kind, b.color ?? null, id, who);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const id = await idOf(ctx);
    await exec("DELETE FROM lookup_items WHERE category_id IN (SELECT id FROM lookup_categories WHERE id = ? AND person = ?)", id, who);
    await exec("DELETE FROM lookup_categories WHERE id = ? AND person = ?", id, who);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to delete");
  }
}
