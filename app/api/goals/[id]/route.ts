import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { personOf } from "@/lib/person";
import { exec } from "@/lib/data/db";

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const id = Number((await ctx.params).id);
    if (!Number.isInteger(id) || id < 1) throw new Error("Invalid id.");
    await exec("DELETE FROM goals WHERE id = ? AND person = ?", id, who);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to delete");
  }
}
