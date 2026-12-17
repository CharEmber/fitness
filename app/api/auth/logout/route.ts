import { NextResponse, type NextRequest } from "next/server";
import { originOk } from "@/lib/auth/config";
import { SESSION_COOKIE } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  if (!originOk(request.headers, request.method)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
