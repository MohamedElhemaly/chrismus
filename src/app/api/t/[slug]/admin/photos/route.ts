import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COPY } from "@/lib/copy";
import {
  detectAudioMime,
  detectImageMime,
  insertMedia,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_BYTES,
  MAX_TENANT_MEDIA_BYTES,
  tenantMediaBytes,
} from "@/lib/media";
import { removePhoto, replaceAudio, replacePhoto } from "@/lib/repo";
import { resolveAdminTenant } from "@/lib/session";
import { AUDIO_SLOTS, PHOTO_SLOTS, type AudioSlot, type PhotoSlot } from "@/lib/types";

const MAX_REQUEST_BYTES = 4.5 * 1024 * 1024;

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
      return NextResponse.json(
        { error: ADMIN_COPY.messages.imageTooLarge },
        { status: 413 }
      );
    }

    // Never read tenantId from formData — authority is exclusively session.tenantId
    const formData = await req.formData();
    const slotRaw = String(formData.get("slot") || "").trim();
    const caption = String(formData.get("caption") || "").trim().slice(0, 60);
    const file = formData.get("file");

    const isPhoto = (PHOTO_SLOTS as readonly string[]).includes(slotRaw);
    const isAudio = (AUDIO_SLOTS as readonly string[]).includes(slotRaw);
    if (!isPhoto && !isAudio) {
      return NextResponse.json({ error: "مكان الملف مش صحيح" }, { status: 400 });
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: isPhoto ? ADMIN_COPY.messages.notAnImage : ADMIN_COPY.messages.notAnAudio },
        { status: 400 }
      );
    }

    const maxBytes = isPhoto ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: isPhoto ? ADMIN_COPY.messages.imageTooLarge : "حجم الصوت أكبر من ٤ ميجا" },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength !== file.size) {
      return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 400 });
    }

    const usedBytes = await tenantMediaBytes(session.tenantId);
    if (usedBytes + buffer.byteLength > MAX_TENANT_MEDIA_BYTES) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.quotaExceeded },
        { status: 413 }
      );
    }

    if (isPhoto) {
      const detected = detectImageMime(buffer);
      if (!detected) {
        return NextResponse.json(
          { error: ADMIN_COPY.messages.notAnImage },
          { status: 400 }
        );
      }
      const media = await insertMedia(
        session.tenantId,
        buffer,
        detected.mimeType,
        detected.ext
      );
      const data = await replacePhoto(
        session.tenantId,
        slotRaw as PhotoSlot,
        media.id,
        caption
      );
      return NextResponse.json({ ok: true, mediaId: media.id, url: media.url, data });
    }

    const detected = detectAudioMime(buffer, file.type);
    if (!detected) {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.notAnAudio },
        { status: 400 }
      );
    }
    const media = await insertMedia(
      session.tenantId,
      buffer,
      detected.mimeType,
      detected.ext
    );
    const data = await replaceAudio(session.tenantId, slotRaw as AudioSlot, media.url);
    return NextResponse.json({ ok: true, mediaId: media.id, url: media.url, data });
  } catch (err) {
    console.error("[tadmin-photos-post] error:", err);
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

    const slotRaw = req.nextUrl.searchParams.get("slot")?.trim() || "";
    if ((PHOTO_SLOTS as readonly string[]).includes(slotRaw)) {
      const data = await removePhoto(session.tenantId, slotRaw as PhotoSlot);
      return NextResponse.json({ ok: true, data });
    }
    if ((AUDIO_SLOTS as readonly string[]).includes(slotRaw)) {
      const data = await replaceAudio(session.tenantId, slotRaw as AudioSlot, null);
      return NextResponse.json({ ok: true, data });
    }

    return NextResponse.json({ error: "مكان الملف مش صحيح" }, { status: 400 });
  } catch (err) {
    console.error("[tadmin-photos-delete] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
