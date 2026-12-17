import { verifyAccessEmail } from "./access";
import { getAuthConfig, isLocalRequest, remoteConfigured } from "./config";
import { readSession } from "./session";

export type AuthResult =
  | { kind: "local" }
  | { kind: "user"; email: string; sessionOk: boolean }
  | { kind: "denied"; status: 401 | 403 | 503; message: string };

// Order matters: local machine, then Cloudflare Access identity, then the allowlist, then the app-password session.
export async function authenticate(headers: Headers, sessionToken: string | undefined): Promise<AuthResult> {
  if (isLocalRequest(headers)) return { kind: "local" };

  const cfg = getAuthConfig();
  if (!remoteConfigured(cfg)) return { kind: "denied", status: 503, message: "Remote access is not configured." };

  const email = await verifyAccessEmail(headers, cfg);
  if (!email) return { kind: "denied", status: 401, message: "Sign in through Cloudflare Access." };
  if (!cfg.users.has(email)) return { kind: "denied", status: 403, message: "This account does not have access." };

  const session = sessionToken ? await readSession(sessionToken, cfg.sessionSecret!) : null;
  return { kind: "user", email, sessionOk: session?.email === email };
}
