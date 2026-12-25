import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DUMMY_PASSWORD_HASH,
  getSessionSecret,
  hashIp,
  verifyPassword,
} from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  clearLoginFailures,
  getAdminByUsername,
  getTenantBySlug,
  recordLoginFailure,
} from "@/lib/repo";
import { setAdminCookie } from "@/lib/session";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    if (!getSessionSecret()) {
      console.error("[tadmin-login] SESSION_SECRET missing");
      return NextResponse.json({ error: ADMIN_COPY.messages.notReady }, { status: 503 });
    }

    const { slug } = await context.params;
    const tenant = await getTenantBySlug(slug);
    const ip = hashIp(req.headers.get("x-forwarded-for"));
    const limitKey = `admin:${tenant ? tenant.id : "unknown"}:${ip}`;
    const allowed = await consumeRateLimit(limitKey, 5, 15 * 60 * 1000);
    if (!allowed) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.rateLimited },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.invalidCredentials },
        { status: 401 }
      );
    }

    // Missing or paused tenant returns identical 401 + dummy hash timing
    if (!tenant || tenant.status === "paused") {
      verifyPassword(parsed.data.password, DUMMY_PASSWORD_HASH);
      return NextResponse.json(
        { error: ADMIN_COPY.messages.invalidCredentials },
        { status: 401 }
      );
    }

    const admin = await getAdminByUsername(
      tenant.id,
      parsed.data.username.toLowerCase()
    );
    if (!admin) {
      verifyPassword(parsed.data.password, DUMMY_PASSWORD_HASH);
      return NextResponse.json(
        { error: ADMIN_COPY.messages.invalidCredentials },
        { status: 401 }
      );
    }

    if (admin.lockedUntil && new Date(admin.lockedUntil).getTime() > Date.now()) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.rateLimited },
        { status: 429 }
      );
    }

    const ok = verifyPassword(parsed.data.password, admin.passwordHash);
    if (!ok) {
      await recordLoginFailure(tenant.id, admin.id);
      return NextResponse.json(
        { error: ADMIN_COPY.messages.invalidCredentials },
        { status: 401 }
      );
    }

    await clearLoginFailures(tenant.id, admin.id);
    const res = NextResponse.json({ ok: true, username: admin.username });
    setAdminCookie(res, tenant.slug, tenant.id, admin.id, admin.sessionEpoch);
    return res;
  } catch (err) {
    console.error("[tadmin-login] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
