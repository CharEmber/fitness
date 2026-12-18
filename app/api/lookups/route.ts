import { NextResponse, type NextRequest } from "next/server";
import { authorizeRequest, errorResponse } from "@/lib/auth/request";
import { DEFAULT_BY_KIND } from "@/lib/colors";
import type { Kind } from "@/lib/types";
import { personOf } from "@/lib/person";
import { insert, query } from "@/lib/data/db";

const KINDS = new Set(["strength", "cardio", "other"]);
const cleanName = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 60) : "");

export async function GET(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const cats = await query<{ id: number; name: string; kind: string; color: string }>("SELECT id, name, kind, color FROM lookup_categories WHERE person = ? ORDER BY sort_order, id", who);
    const items = await query<{ id: number; category_id: number; name: string }>("SELECT id, category_id, name FROM lookup_items WHERE category_id IN (SELECT id FROM lookup_categories WHERE person = ?) ORDER BY sort_order, id", who);
    return NextResponse.json(cats.map((c) => ({ ...c, items: items.filter((i) => i.category_id === c.id).map((i) => ({ id: i.id, name: i.name })) })));
  } catch (err) {
    return errorResponse(err, "Failed to load");
  }
}

// Body: { category: { name, kind } }  or  { item: { category_id, name } }
export async function POST(request: NextRequest) {
  try {
    await authorizeRequest(request);
    const who = personOf(request);
    const b = (await request.json().catch(() => null)) as { category?: { name?: unknown; kind?: string }; item?: { category_id?: unknown; name?: unknown } } | null;
    if (b?.category) {
      const name = cleanName(b.category.name);
      if (!name) throw new Error("Give it a name.");
      if (!b.category.kind || !KINDS.has(b.category.kind)) throw new Error("Pick what it counts as.");
      const id = await insert("INSERT INTO lookup_categories (name, kind, color, sort_order, person) VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM lookup_categories WHERE person = ?), ?)", name, b.category.kind, DEFAULT_BY_KIND[b.category.kind as Kind], who, who);
      return NextResponse.json({ id }, { status: 201 });
    }
    if (b?.item) {
      const name = cleanName(b.item.name);
      const cat = Number(b.item.category_id);
      if (!name) throw new Error("Give it a name.");
      if (!Number.isInteger(cat)) throw new Error("Invalid category.");
      const own = await query("SELECT id FROM lookup_categories WHERE id = ? AND person = ?", cat, who);
      if (!own.length) throw new Error("Invalid category.");
      const id = await insert("INSERT INTO lookup_items (category_id, name, sort_order) VALUES (?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM lookup_items WHERE category_id = ?))", cat, name, cat);
      return NextResponse.json({ id }, { status: 201 });
    }
    throw new Error("Nothing to add.");
  } catch (err) {
    return errorResponse(err, "Failed to save");
  }
}
