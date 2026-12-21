import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

const PUBLIC_COOKIE_NAME = "gift_unlock_session";
const ADMIN_COOKIE_NAME = "gift_admin_session";
const PUBLIC_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const ADMIN_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  // Deterministic fallback so cookies survive cold starts if SESSION_SECRET wasn't set yet
  const seed = `${process.env.ADMIN_PASSWORD || "admin2027"}:${process.env.TURSO_DATABASE_URL || "local-gift"}:zeko-2027`;
  return crypto.createHash("sha256").update(seed).digest("hex");
}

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
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    // Burn equal time without throwing
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string | undefined): T | null {
  if (!token) return null;
  const dotIdx = token.indexOf(".");
  if (dotIdx <= 0) return null;
  const data = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(data)
    .digest("base64url");
  if (!safeCompareStrings(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as T;
    if (typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setPublicUnlockCookie(res: NextResponse, passwordVersion: string): void {
  const token = signToken({
    scope: "public",
    pv: passwordVersion,
    exp: Date.now() + PUBLIC_MAX_AGE * 1000,
  });
  res.cookies.set(PUBLIC_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PUBLIC_MAX_AGE,
  });
}

export function clearPublicUnlockCookie(res: NextResponse): void {
  res.cookies.set(PUBLIC_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isPublicUnlocked(currentPasswordHash: string): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(PUBLIC_COOKIE_NAME)?.value;
  const parsed = verifyToken<{ scope: string; pv: string; exp: number }>(token);
  if (!parsed || parsed.scope !== "public") return false;
  const expectedVersion = crypto
    .createHash("sha256")
    .update(currentPasswordHash)
    .digest("hex")
    .slice(0, 16);
  return safeCompareStrings(parsed.pv, expectedVersion);
}

export function getPasswordVersion(passwordHash: string): string {
  return crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

export function getAdminCredentials(): { username: string; password: string } {
  return {
    username: process.env.ADMIN_USERNAME?.trim() || "admin",
    password: process.env.ADMIN_PASSWORD?.trim() || "admin2027",
  };
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const expected = getAdminCredentials();
  const userOk = safeCompareStrings(username.trim(), expected.username);
  const passOk = safeCompareStrings(password, expected.password);
  return userOk && passOk;
}

export function setAdminSessionCookie(res: NextResponse, username: string): void {
  const token = signToken({
    scope: "admin",
    sub: username,
    exp: Date.now() + ADMIN_MAX_AGE * 1000,
  });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  });
}

export function clearAdminSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const parsed = verifyToken<{ scope: string; sub: string; exp: number }>(token);
  if (!parsed || parsed.scope !== "admin") return false;
  const expected = getAdminCredentials();
  return safeCompareStrings(parsed.sub, expected.username);
}
