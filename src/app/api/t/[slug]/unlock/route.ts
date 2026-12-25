import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionSecret, hashIp, verifyPassword } from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import { consumeRateLimit } from "@/lib/rate-limit";
import { getGatePasswordHash, getPublicPayload, getTenantBySlug } from "@/lib/repo";
import { setGateCookie } from "@/lib/session";

const unlockSchema = z.object({
  password: z.string().min(4).max(64),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    if (!getSessionSecret()) {
      console.error("[unlock] SESSION_SECRET missing");
      return NextResponse.json({ error: ADMIN_COPY.messages.notReady }, { status: 503 });
    }

    const { slug } = await context.params;
    const tenant = await getTenantBySlug(slug);
    if (!tenant || tenant.status !== "live") {
      return new NextResponse(null, { status: 404 });
    }

    const ip = hashIp(req.headers.get("x-forwarded-for"));
    const allowed = await consumeRateLimit(
      `gate:${tenant.id}:${ip}`,
      10,
      15 * 60 * 1000
    );
    if (!allowed) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.rateLimited },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.gatePasswordRange },
        { status: 400 }
      );
    }

    const hash = await getGatePasswordHash(tenant.id);
    if (!hash || !verifyPassword(parsed.data.password, hash)) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.wrongGatePassword },
        { status: 401 }
      );
    }

    const payload = await getPublicPayload(tenant.id);
    const res = NextResponse.json({ ok: true, payload });
    setGateCookie(res, tenant.slug, tenant.id);
    return res;
  } catch (err) {
    console.error("[unlock] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
