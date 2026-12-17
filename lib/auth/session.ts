import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "__Host-fitness_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const ISSUER = "fitness-app";
const AUDIENCE = "fitness-session";

const key = (secret: string) => new TextEncoder().encode(secret);

export async function createSession(email: string, secret: string): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(key(secret));
}

export async function readSession(token: string, secret: string): Promise<{ email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, key(secret), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    return typeof payload.email === "string" ? { email: payload.email.toLowerCase() } : null;
  } catch {
    return null;
  }
}
