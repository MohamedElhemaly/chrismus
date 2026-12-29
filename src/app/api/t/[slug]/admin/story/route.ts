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
  addStorySlide,
  deleteStorySlide,
  getAdminPayload,
  reorderStorySlides,
  replaceStorySlideMedia,
  updateStorySlide,
} from "@/lib/repo";
import { resolveAdminTenant } from "@/lib/session";
import {
  MAX_STORY_CAPTION,
  MAX_STORY_SLIDES,
  STORY_BG_COLORS,
  type StoryBgColor,
} from "@/lib/types";

const MAX_REQUEST_BYTES = 3 * 1024 * 1024;

const patchSchema = z.object({
  order: z.array(z.string().uuid()).max(MAX_STORY_SLIDES).optional(),
  slides: z
    .array(
      z.object({
        id: z.string().uuid(),
        caption: z.string().trim().max(MAX_STORY_CAPTION).optional(),
        bgColor: z.enum(STORY_BG_COLORS).optional(),
      })
    )
    .max(MAX_STORY_SLIDES)
    .optional(),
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
    const kind = String(form.get("kind") || "photo") === "text" ? "text" : "photo";
    const caption = String(form.get("caption") || "").trim().slice(0, MAX_STORY_CAPTION);
    const bgRaw = String(form.get("bgColor") || "wine");
    const bgColor: StoryBgColor = (STORY_BG_COLORS as readonly string[]).includes(bgRaw)
      ? (bgRaw as StoryBgColor)
      : "wine";

    if (kind === "text") {
      if (!caption) {
        return NextResponse.json({ error: ADMIN_COPY.messages.replyEmpty }, { status: 400 });
      }
      const data = await addStorySlide(session.tenantId, {
        kind: "text",
        mediaId: null,
        caption,
        bgColor,
      });
      return NextResponse.json({ ok: true, data });
    }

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
    const replaceId = String(form.get("replaceId") || "").trim();
    const data = replaceId
      ? await replaceStorySlideMedia(session.tenantId, replaceId, media.id)
      : await addStorySlide(session.tenantId, {
          kind: "photo",
          mediaId: media.id,
          caption,
          bgColor,
        });
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    if (err instanceof Error && err.message === "STORY_FULL") {
      return NextResponse.json({ error: ADMIN_COPY.messages.storyFull }, { status: 409 });
    }
    if (err instanceof Error && err.message === "STORY_NOT_FOUND") {
      return new NextResponse(null, { status: 404 });
    }
    console.error("[tadmin-story-post] error:", err);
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

    let data = await getAdminPayload(session.tenantId);
    if (parsed.data.order) {
      data = await reorderStorySlides(session.tenantId, parsed.data.order);
    }
    if (parsed.data.slides) {
      for (const slide of parsed.data.slides) {
        data = await updateStorySlide(session.tenantId, slide.id, {
          caption: slide.caption,
          bgColor: slide.bgColor,
        });
      }
    }
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("[tadmin-story-patch] error:", err);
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
    const data = await deleteStorySlide(session.tenantId, id);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    if (err instanceof Error && err.message === "STORY_NOT_FOUND") {
      return new NextResponse(null, { status: 404 });
    }
    console.error("[tadmin-story-delete] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
