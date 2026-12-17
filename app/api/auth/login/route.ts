import { NextResponse, type NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { getAuthConfig, originOk } from "@/lib/auth/config";
import { verifyPassword } from "@/lib/auth/password";
import { clearLoginFailures, loginRetryAfterSeconds, recordLoginFailure } from "@/lib/auth/throttle";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createSession } from "@/lib/auth/session";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: NextRequest) {
  if (!originOk(request.headers, request.method)) {
    return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const auth = await authenticate(request.headers, undefined);
  if (auth.kind === "local") return NextResponse.json({ ok: true, local: true });
  if (auth.kind === "denied") return NextResponse.json({ error: auth.message }, { status: auth.status });

  const cfg = getAuthConfig();
  const throttleKey = `${auth.email}|${request.headers.get("cf-connecting-ip") ?? "unknown"}`;
  const retryAfter = await loginRetryAfterSeconds(throttleKey);
  if (retryAfter > 0) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  const ok = password.length > 0 && password.length <= 256 && (await verifyPassword(password, cfg.passwordHash!));

  if (!ok) {
    await recordLoginFailure(throttleKey);
    await sleep(600);
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  await clearLoginFailures(throttleKey);
  const token = await createSession(auth.email, cfg.sessionSecret!);
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}
