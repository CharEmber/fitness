export interface AuthConfig {
  sessionSecret?: string;
  passwordHash?: string;
}

export function getAuthConfig(): AuthConfig {
  return {
    sessionSecret: process.env.APP_SESSION_SECRET?.trim() || undefined,
    passwordHash: process.env.APP_PASSWORD_HASH?.trim() || undefined,
  };
}

// Remote access needs both secrets; anything missing means "closed".
export function remoteConfigured(cfg: AuthConfig): boolean {
  return Boolean(cfg.sessionSecret && cfg.sessionSecret.length >= 32 && cfg.passwordHash);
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
