import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DUMMY_PASSWORD_HASH,
  getSessionSecret,
  hashIp,
  safeCompareStrings,
  verifyPassword,
} from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import { getOwnerConfig, setOwnerCookie } from "@/lib/owner";
import { consumeRateLimit } from "@/lib/rate-limit";

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  try {
    if (!getSessionSecret()) {
      console.error("[owner-login] SESSION_SECRET missing");
      return NextResponse.json({ error: ADMIN_COPY.messages.notReady }, { status: 503 });
    }
    const config = getOwnerConfig();
    if (!config) {
      return NextResponse.json({ error: ADMIN_COPY.messages.notReady }, { status: 503 });
    }

    const ip = hashIp(req.headers.get("x-forwarded-for"));
    const allowed = await consumeRateLimit(`owner:${ip}`, 5, 15 * 60 * 1000);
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

    const userOk = safeCompareStrings(parsed.data.username, config.username);
    const passOk = userOk
      ? verifyPassword(parsed.data.password, config.passwordHash)
      : verifyPassword(parsed.data.password, DUMMY_PASSWORD_HASH);

    if (!userOk || !passOk) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.invalidCredentials },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true, username: config.username });
    setOwnerCookie(res);
    return res;
  } catch (err) {
    console.error("[owner-login] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
