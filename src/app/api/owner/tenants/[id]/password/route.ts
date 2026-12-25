import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COPY } from "@/lib/copy";
import { requireOwner } from "@/lib/owner";
import { asTenantId, resetAdminPassword } from "@/lib/repo";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const owner = await requireOwner();
    if (!owner) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }
    const { id } = await context.params;
    const res = await resetAdminPassword(asTenantId(id));
    return NextResponse.json({ ok: true, username: res.username, password: res.password });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "ADMIN_NOT_FOUND") {
      return NextResponse.json({ error: "العميل مش موجود" }, { status: 404 });
    }
    console.error("[owner-tenant-reset] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
