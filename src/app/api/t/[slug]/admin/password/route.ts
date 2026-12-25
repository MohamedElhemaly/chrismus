import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import { getAdminById, setAdminPassword } from "@/lib/repo";
import { resolveAdminTenant, setAdminCookie } from "@/lib/session";

const passwordSchema = z.object({
  current: z.string().min(1).max(200),
  next: z.string().min(10).max(200),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await resolveAdminTenant(slug);
    if (!session) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = passwordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.passwordShort },
        { status: 400 }
      );
    }

    const admin = await getAdminById(session.tenantId, session.adminId);
    if (!admin || !verifyPassword(parsed.data.current, admin.passwordHash)) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.invalidCredentials },
        { status: 401 }
      );
    }

    const newEpoch = await setAdminPassword(
      session.tenantId,
      session.adminId,
      hashPassword(parsed.data.next)
    );

    const res = NextResponse.json({ ok: true });
    setAdminCookie(res, slug, session.tenantId, session.adminId, newEpoch);
    return res;
  } catch (err) {
    console.error("[tadmin-password] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
