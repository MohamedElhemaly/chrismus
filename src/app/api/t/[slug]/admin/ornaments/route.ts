import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COPY } from "@/lib/copy";
import {
  detectImageMime,
  insertMedia,
  MAX_IMAGE_BYTES,
  MAX_TENANT_MEDIA_BYTES,
  tenantMediaBytes,
} from "@/lib/media";
import {
  removeTreeOrnament,
  replaceTreeOrnament,
  updateTreeOrnamentText,
} from "@/lib/repo";
import { resolveAdminTenant } from "@/lib/session";
import {
  MAX_ORNAMENT_CAPTION,
  MAX_ORNAMENT_DATE,
  TREE_ORNAMENT_COUNT,
} from "@/lib/types";

const MAX_REQUEST_BYTES = 3 * 1024 * 1024;

const patchSchema = z.object({
  position: z.number().int().min(0).max(TREE_ORNAMENT_COUNT - 1),
  caption: z.string().trim().max(MAX_ORNAMENT_CAPTION).optional(),
  dateLabel: z.string().trim().max(MAX_ORNAMENT_DATE).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const session = await resolveAdminTenant(slug);
    if (!session) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }

    const declaredLen = Number(req.headers.get("content-length") || "0");
    if (declaredLen > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.imageTooLarge }, { status: 413 });
    }

    const form = await req.formData();
    const position = Number(form.get("position"));
    if (!Number.isInteger(position) || position < 0 || position >= TREE_ORNAMENT_COUNT) {
      return NextResponse.json({ error: "مكان الزينة مش صحيح" }, { status: 400 });
    }
    const caption = String(form.get("caption") || "").trim().slice(0, MAX_ORNAMENT_CAPTION);
    const dateLabel = String(form.get("dateLabel") || "").trim().slice(0, MAX_ORNAMENT_DATE);
    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: ADMIN_COPY.messages.notAnImage }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.imageTooLarge }, { status: 413 });
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength !== file.size) {
      return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 400 });
    }
    if ((await tenantMediaBytes(session.tenantId)) + buffer.byteLength > MAX_TENANT_MEDIA_BYTES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.quotaExceeded }, { status: 413 });
    }
    const detected = detectImageMime(buffer);
    if (!detected) {
      return NextResponse.json({ error: ADMIN_COPY.messages.notAnImage }, { status: 400 });
    }

    const media = await insertMedia(session.tenantId, buffer, detected.mimeType, detected.ext);
    const data = await replaceTreeOrnament(
      session.tenantId,
      position,
      media.id,
      caption,
      dateLabel
    );
    return NextResponse.json({ ok: true, mediaId: media.id, url: media.url, data });
  } catch (err) {
    console.error("[tadmin-ornaments-post] error:", err);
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
    const body = await req.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 400 });
    }
    const data = await updateTreeOrnamentText(session.tenantId, parsed.data.position, {
      caption: parsed.data.caption,
      dateLabel: parsed.data.dateLabel,
    });
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("[tadmin-ornaments-patch] error:", err);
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
    const pos = Number(req.nextUrl.searchParams.get("position"));
    if (!Number.isInteger(pos) || pos < 0 || pos >= TREE_ORNAMENT_COUNT) {
      return NextResponse.json({ error: "مكان الزينة مش صحيح" }, { status: 400 });
    }
    const data = await removeTreeOrnament(session.tenantId, pos);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("[tadmin-ornaments-delete] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
