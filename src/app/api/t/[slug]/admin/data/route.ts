import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COPY } from "@/lib/copy";
import { getAdminPayload } from "@/lib/repo";
import { resolveAdminTenant } from "@/lib/session";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await resolveAdminTenant(slug);
    if (!session) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }
    const data = await getAdminPayload(session.tenantId);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[tadmin-data] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
