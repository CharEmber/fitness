import { getAuthConfig, isLocalRequest, remoteConfigured } from "./config";
import { readSession } from "./session";

export type AuthResult =
  | { kind: "local" }
  | { kind: "user"; sessionOk: boolean }
  | { kind: "denied"; status: 503; message: string };

// The local machine is trusted; everyone else needs a session from entering the shared app password.
export async function authenticate(headers: Headers, sessionToken: string | undefined): Promise<AuthResult> {
  if (isLocalRequest(headers)) return { kind: "local" };

  const cfg = getAuthConfig();
  if (!remoteConfigured(cfg)) return { kind: "denied", status: 503, message: "Remote access is not configured." };

  return { kind: "user", sessionOk: sessionToken ? await readSession(sessionToken, cfg.sessionSecret!) : false };
}
