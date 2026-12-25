import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import {
  getSessionSecret,
  hashPasswordVersion,
  safeCompareStrings,
  signToken,
  verifyToken,
} from "@/lib/auth";

export const OWNER_COOKIE_NAME = "sg_owner";
const OWNER_MAX_AGE_SEC = 60 * 60 * 12; // 12 hours

interface OwnerTokenPayload {
  v: 1;
  scope: "owner";
  sub: string;
  pv: string;
  exp: number;
}

export function getOwnerConfig(): { username: string; passwordHash: string } | null {
  const username = process.env.SUPER_ADMIN_USERNAME?.trim();
  const passwordHash = process.env.SUPER_ADMIN_PASSWORD_HASH?.trim();
  if (!username) {
    console.error("[owner] SUPER_ADMIN_USERNAME is missing.");
    return null;
  }
  if (!passwordHash || !passwordHash.startsWith("scrypt:")) {
    console.error("[owner] SUPER_ADMIN_PASSWORD_HASH is missing or invalid.");
    return null;
  }
  return { username, passwordHash };
}

export function setOwnerCookie(res: NextResponse): void {
  const secret = getSessionSecret();
  const config = getOwnerConfig();
  if (!secret || !config) throw new Error("OWNER_CONFIG_MISSING");
  const token = signToken(
    {
      v: 1,
      scope: "owner",
      sub: config.username,
      pv: hashPasswordVersion(config.passwordHash),
      exp: Date.now() + OWNER_MAX_AGE_SEC * 1000,
    },
    secret
  );
  res.cookies.set(OWNER_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OWNER_MAX_AGE_SEC,
  });
}

export function clearOwnerCookie(res: NextResponse): void {
  res.cookies.set(OWNER_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function requireOwner(): Promise<{ username: string } | null> {
  const secret = getSessionSecret();
  const config = getOwnerConfig();
  if (!secret || !config) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(OWNER_COOKIE_NAME)?.value;
  return verifyOwnerToken(token);
}

export function verifyOwnerToken(token: string | undefined): { username: string } | null {
  const secret = getSessionSecret();
  const config = getOwnerConfig();
  if (!secret || !config || !token) return null;
  const parsed = verifyToken<OwnerTokenPayload>(token, secret);
  if (
    !parsed ||
    parsed.v !== 1 ||
    parsed.scope !== "owner" ||
    typeof parsed.sub !== "string" ||
    typeof parsed.pv !== "string"
  ) {
    return null;
  }
  if (!safeCompareStrings(parsed.sub, config.username)) return null;
  if (!safeCompareStrings(parsed.pv, hashPasswordVersion(config.passwordHash))) return null;
  return { username: config.username };
}
