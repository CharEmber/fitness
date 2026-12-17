import { createRemoteJWKSet, jwtVerify } from "jose";
import type { AuthConfig } from "./config";

type Jwks = ReturnType<typeof createRemoteJWKSet>;
const jwksByUrl = new Map<string, Jwks>();

function jwksFor(url: string): Jwks {
  let jwks = jwksByUrl.get(url);
  if (!jwks) {
    jwks = createRemoteJWKSet(new URL(url));
    jwksByUrl.set(url, jwks);
  }
  return jwks;
}

// Returns the verified email from the Cloudflare Access token, or null if absent/invalid.
export async function verifyAccessEmail(headers: Headers, cfg: AuthConfig): Promise<string | null> {
  const token = headers.get("cf-access-jwt-assertion");
  if (!token || !cfg.jwksUrl || !cfg.teamDomain || !cfg.aud) return null;
  // CF_ACCESS_AUD may list several Access applications, comma-separated (e.g. old and new address).
  const audiences = cfg.aud.split(",").map((a) => a.trim()).filter(Boolean);
  if (audiences.length === 0) return null;
  try {
    const { payload } = await jwtVerify(token, jwksFor(cfg.jwksUrl), {
      issuer: `https://${cfg.teamDomain}`,
      audience: audiences,
      algorithms: ["RS256"],
      clockTolerance: 5,
    });
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    return email || null;
  } catch {
    return null;
  }
}
