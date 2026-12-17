export interface AuthConfig {
  teamDomain?: string;
  aud?: string;
  jwksUrl?: string;
  users: Set<string>;
  sessionSecret?: string;
  passwordHash?: string;
}

// APP_USERS format: "a@x.com,b@x.com"
export function parseUsers(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(/[;,]/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function getAuthConfig(): AuthConfig {
  const teamDomain = process.env.CF_ACCESS_TEAM_DOMAIN?.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "");
  return {
    teamDomain: teamDomain || undefined,
    aud: process.env.CF_ACCESS_AUD?.trim() || undefined,
    jwksUrl:
      process.env.CF_ACCESS_JWKS_URL?.trim() || (teamDomain ? `https://${teamDomain}/cdn-cgi/access/certs` : undefined),
    users: parseUsers(process.env.APP_USERS),
    sessionSecret: process.env.APP_SESSION_SECRET?.trim() || undefined,
    passwordHash: process.env.APP_PASSWORD_HASH?.trim() || undefined,
  };
}

// Remote access needs every layer configured; anything missing means "closed".
export function remoteConfigured(cfg: AuthConfig): boolean {
  return Boolean(
    cfg.teamDomain &&
      cfg.aud &&
      cfg.jwksUrl &&
      cfg.users.size > 0 &&
      cfg.sessionSecret &&
      cfg.sessionSecret.length >= 32 &&
      cfg.passwordHash,
  );
}

const PROXY_HEADERS = ["cf-ray", "cf-connecting-ip", "cf-access-jwt-assertion", "cf-visitor"];

// "Local" means: addressed to localhost AND not relayed by a proxy/tunnel.
export function isLocalRequest(headers: Headers): boolean {
  const host = (headers.get("host") ?? "").toLowerCase();
  const hostname = host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.replace(/:\d+$/, "");
  const localHost = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  if (!localHost) return false;
  return !PROXY_HEADERS.some((h) => headers.has(h));
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Blocks cross-site form/fetch posts: browsers always send Origin on those.
export function originOk(headers: Headers, method: string): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return true;
  const origin = headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === headers.get("host");
  } catch {
    return false;
  }
}
