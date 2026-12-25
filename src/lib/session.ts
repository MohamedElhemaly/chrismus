import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getSessionSecret, signToken, verifyToken } from "@/lib/auth";
import { asTenantId, getAdminById, getTenantSlugById, type TenantId } from "@/lib/repo";

export const ADMIN_COOKIE_NAME = "sg_admin";
const ADMIN_MAX_AGE_SEC = 60 * 60 * 24 * 7; // 7 days
const GATE_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30 days

export interface AdminTokenPayload {
  v: 1;
  scope: "tadmin";
  tid: string;
  aid: string;
  ep: number;
  exp: number;
}

export interface GateTokenPayload {
  v: 1;
  scope: "gate";
  tid: string;
  exp: number;
}

export function getGateCookieName(slug: string): string {
  return `sg_gate_${slug}`;
}

export function tenantCookiePath(slug: string): string {
  return `/t/${slug}`;
}

export function setAdminCookie(
  res: NextResponse,
  slug: string,
  tenantId: TenantId,
  adminId: string,
  sessionEpoch: number
): void {
  const secret = getSessionSecret();
  if (!secret) throw new Error("SESSION_SECRET_MISSING");
  const token = signToken(
    {
      v: 1,
      scope: "tadmin",
      tid: tenantId,
      aid: adminId,
      ep: sessionEpoch,
      exp: Date.now() + ADMIN_MAX_AGE_SEC * 1000,
    },
    secret
  );
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: tenantCookiePath(slug),
    maxAge: ADMIN_MAX_AGE_SEC,
  });
}

export function clearAdminCookie(res: NextResponse, slug: string): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: tenantCookiePath(slug),
    maxAge: 0,
  });
}

export function setGateCookie(res: NextResponse, slug: string, tenantId: TenantId): void {
  const secret = getSessionSecret();
  if (!secret) throw new Error("SESSION_SECRET_MISSING");
  const token = signToken(
    {
      v: 1,
      scope: "gate",
      tid: tenantId,
      exp: Date.now() + GATE_MAX_AGE_SEC * 1000,
    },
    secret
  );
  res.cookies.set(getGateCookieName(slug), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: tenantCookiePath(slug),
    maxAge: GATE_MAX_AGE_SEC,
  });
}

export function clearGateCookie(res: NextResponse, slug: string): void {
  res.cookies.set(getGateCookieName(slug), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: tenantCookiePath(slug),
    maxAge: 0,
  });
}

export async function resolveAdminTenant(
  slug: string
): Promise<{ tenantId: TenantId; adminId: string; username: string } | null> {
  const secret = getSessionSecret();
  if (!secret) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminTokenForSlug(token, slug);
}

// Pure token verifier also reused by scripts/isolation-check.ts
export async function verifyAdminTokenForSlug(
  token: string | undefined,
  slug: string
): Promise<{ tenantId: TenantId; adminId: string; username: string } | null> {
  const secret = getSessionSecret();
  if (!secret || !token) return null;
  const parsed = verifyToken<AdminTokenPayload>(token, secret);
  if (
    !parsed ||
    parsed.v !== 1 ||
    parsed.scope !== "tadmin" ||
    typeof parsed.tid !== "string" ||
    typeof parsed.aid !== "string" ||
    typeof parsed.ep !== "number"
  ) {
    return null;
  }

  const tenantId = asTenantId(parsed.tid);
  // Load admin by (tenant_id, admin_id) pair TOGETHER, never admin_id alone
  const admin = await getAdminById(tenantId, parsed.aid);
  if (!admin) return null;
  if (admin.sessionEpoch !== parsed.ep) return null;

  const actualSlug = await getTenantSlugById(tenantId);
  if (!actualSlug || actualSlug !== slug) return null;

  return { tenantId, adminId: admin.id, username: admin.username };
}

export async function resolveGate(slug: string, tenantId: TenantId): Promise<boolean> {
  const secret = getSessionSecret();
  if (!secret) return false;
  const cookieStore = await cookies();
  const token = cookieStore.get(getGateCookieName(slug))?.value;
  return verifyGateToken(token, tenantId);
}

export function verifyGateToken(token: string | undefined, tenantId: TenantId): boolean {
  const secret = getSessionSecret();
  if (!secret || !token) return false;
  const parsed = verifyToken<GateTokenPayload>(token, secret);
  if (!parsed || parsed.v !== 1 || parsed.scope !== "gate") return false;
  return parsed.tid === tenantId;
}
