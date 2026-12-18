import { NextResponse, type NextRequest } from "next/server";
import { authenticate } from "./index";
import { originOk } from "./config";
import { SESSION_COOKIE } from "./session";

export class AuthError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Route handlers call this themselves instead of trusting that the proxy ran first.
export async function authorizeRequest(request: NextRequest): Promise<{ local: boolean; email?: string }> {
  if (!originOk(request.headers, request.method)) throw new AuthError(403, "Cross-site request blocked.");
  const auth = await authenticate(request.headers, request.cookies.get(SESSION_COOKIE)?.value);
  if (auth.kind === "local") return { local: true };
  if (auth.kind === "denied") throw new AuthError(auth.status, auth.message);
  if (!auth.sessionOk) throw new AuthError(401, "Password required.");
  return { local: false, email: auth.email };
}

export function errorResponse(err: unknown, fallback: string): NextResponse {
  if (err instanceof AuthError) return NextResponse.json({ error: err.message, who: err.status === 409 }, { status: err.status });
  return NextResponse.json({ error: err instanceof Error ? err.message : fallback }, { status: 400 });
}
