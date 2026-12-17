import { scrypt, timingSafeEqual } from "node:crypto";

// Hash format: "scrypt.N=16384,r=8,p=1.<saltHex>.<hashHex>"  (no "$", so .env expansion can't mangle it).
// The cost settings travel with the hash, so they can be tuned later without a code change.
// scripts/setup-auth.mjs produces hashes in this format.
const KEY_LENGTH = 32;

function derive(password: string, salt: Buffer, N: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, KEY_LENGTH, { N, r, p, maxmem: 256 * 1024 * 1024 }, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, paramText, saltHex, hashHex] = stored.split(".");
  if (scheme !== "scrypt" || !paramText || !saltHex || !hashHex) return false;

  const params = Object.fromEntries(paramText.split(",").map((kv) => kv.split("=")));
  const N = Number(params.N);
  const r = Number(params.r);
  const p = Number(params.p);
  const sane = Number.isInteger(N) && N >= 1024 && N <= 2 ** 17 && (N & (N - 1)) === 0;
  if (!sane || !Number.isInteger(r) || r < 1 || r > 16 || !Number.isInteger(p) || p < 1 || p > 4) return false;

  const expected = Buffer.from(hashHex, "hex");
  if (expected.length !== KEY_LENGTH) return false;
  const actual = await derive(password, Buffer.from(saltHex, "hex"), N, r, p);
  return timingSafeEqual(actual, expected);
}
