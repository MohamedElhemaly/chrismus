import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COPY } from "@/lib/copy";
import {
  deleteReply,
  listReplies,
  markRepliesRead,
  replyUnreadCount,
} from "@/lib/repo";
import { resolveAdminTenant } from "@/lib/session";

const patchSchema = z.object({
  ids: z.array(z.string().uuid()).max(200).optional(),
});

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
    const [replies, unreadCount] = await Promise.all([
      listReplies(session.tenantId),
      replyUnreadCount(session.tenantId),
    ]);
    return NextResponse.json(
      { replies, unreadCount },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[tadmin-replies-get] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}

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
    const body = await req.json().catch(() => ({}));
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 400 });
    }
    const data = await markRepliesRead(session.tenantId, parsed.data.ids);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("[tadmin-replies-patch] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await resolveAdminTenant(slug);
    if (!session) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }
    const id = req.nextUrl.searchParams.get("id")?.trim() || "";
    if (!id) {
      return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 400 });
    }
    const data = await deleteReply(session.tenantId, id);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    if (err instanceof Error && err.message === "REPLY_NOT_FOUND") {
      return new NextResponse(null, { status: 404 });
    }
    console.error("[tadmin-replies-delete] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
