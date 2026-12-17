import { NextResponse, type NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { originOk } from "@/lib/auth/config";
import { SESSION_COOKIE } from "@/lib/auth/session";

// On Workers the app sees the real public https address, so a standard absolute redirect is correct.
function redirectTo(request: NextRequest, location: string): NextResponse {
  return NextResponse.redirect(new URL(location, request.url), 307);
}

function deny(status: number, message: string, isApi: boolean): NextResponse {
  if (isApi) return NextResponse.json({ error: message }, { status });
  return new NextResponse(`<!doctype html><title>Access denied</title><p style="font-family:sans-serif">${message}</p>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  if (!originOk(request.headers, request.method)) {
    return deny(403, "Cross-site request blocked.", isApi);
  }

  const auth = await authenticate(request.headers, request.cookies.get(SESSION_COOKIE)?.value);

  if (auth.kind === "local") {
    return pathname === "/login" ? redirectTo(request, "/") : NextResponse.next();
  }
  if (auth.kind === "denied") return deny(auth.status, auth.message, isApi);

  if (auth.sessionOk) {
    return pathname === "/login" ? redirectTo(request, "/") : NextResponse.next();
  }

  // Signed in through Cloudflare but hasn't entered the app password yet.
  if (pathname === "/login" || pathname === "/api/auth/login") return NextResponse.next();
  if (isApi) return NextResponse.json({ error: "Password required.", login: true }, { status: 401 });
  return redirectTo(request, `/login?next=${encodeURIComponent(pathname + search)}`);
}

// Everything except Next's static files. API routes and pages both go through here,
// and route handlers re-check on their own, so a matcher mistake can't open a hole.
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
