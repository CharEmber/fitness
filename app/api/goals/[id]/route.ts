import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { exec } from "@/lib/data/db";

export async function DELETE(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    await authorizeRequest(request);
    const id = Number((await ctx.params).id);
    if (!Number.isInteger(id) || id < 1) throw new Error("Invalid id.");
    await exec("DELETE FROM goals WHERE id = ?", id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, "Failed to delete");
  }
}
