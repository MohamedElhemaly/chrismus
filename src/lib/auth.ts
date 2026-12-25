import crypto from "crypto";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

// Pre-computed valid scrypt dummy hash for constant-time missing-user login checks
export const DUMMY_PASSWORD_HASH = hashPassword("dummy-timing-shield-never-matches-000");

export function getSessionSecret(): string | null {
  const configured = process.env.SESSION_SECRET?.trim();
  if (!configured || configured.length < 32) {
    return null;
  }
  return configured;
}

export function requireSessionSecret(): string {
  const secret = getSessionSecret();
  if (!secret) {
    console.error("[auth] SESSION_SECRET is missing or shorter than 32 characters.");
    throw new Error("SESSION_SECRET_MISSING");
  }
  return secret;
}

export function signToken(payload: Record<string, unknown>, secret: string): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken<T extends { exp: number }>(
  token: string | undefined,
  secret: string
): T | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const data = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!data || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  if (!safeCompareStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function hashPasswordVersion(hash: string): string {
  return crypto.createHash("sha256").update(hash).digest("hex").slice(0, 16);
}

export function hashIp(forwardedForHeader: string | null): string {
  const secret = getSessionSecret() || "unconfigured-secret";
  const firstHop = (forwardedForHeader || "unknown").split(",")[0].trim() || "unknown";
  return crypto.createHash("sha256").update(`${secret}|${firstHop}`).digest("hex").slice(0, 24);
}

const PASSWORD_ALPHABET =
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-";

export function generateRandomPassword(length = 20): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += PASSWORD_ALPHABET[bytes[i] % PASSWORD_ALPHABET.length];
  }
  return out;
}
