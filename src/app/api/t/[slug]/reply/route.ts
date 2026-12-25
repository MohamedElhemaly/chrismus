import { NextRequest, NextResponse } from "next/server";
import { hashIp } from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import {
  detectAudioMime,
  insertMedia,
  MAX_REPLY_AUDIO_BYTES,
  MAX_TENANT_REPLIES,
  MAX_TENANT_REPLY_BYTES,
  replyMediaBytes,
} from "@/lib/media";
import { consumeRateLimit } from "@/lib/rate-limit";
import { addReply, countReplies, getTenantBySlug } from "@/lib/repo";
import { resolveGate } from "@/lib/session";
import { MAX_REPLY_CHARS } from "@/lib/types";

const MAX_REQUEST_BYTES = 3 * 1024 * 1024;

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const tenant = await getTenantBySlug(slug);
    if (!tenant || tenant.status !== "live") {
      return new NextResponse(null, { status: 404 });
    }

    // The gate cookie is the visitor's proof. No cookie, no reply.
    if (!(await resolveGate(slug, tenant.id))) {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyLocked }, { status: 401 });
    }

    const ip = hashIp(req.headers.get("x-forwarded-for"));
    const perVisitor = await consumeRateLimit(
      `reply:${tenant.id}:${ip}`,
      5,
      60 * 60 * 1000
    );
    const perTenant = await consumeRateLimit(`replyall:${tenant.id}`, 60, 60 * 60 * 1000);
    if (!perVisitor || !perTenant) {
      return NextResponse.json({ error: ADMIN_COPY.messages.rateLimited }, { status: 429 });
    }

    const declaredLen = Number(req.headers.get("content-length") || "0");
    if (declaredLen > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyTooLong }, { status: 413 });
    }

    if ((await countReplies(tenant.id)) >= MAX_TENANT_REPLIES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyFull }, { status: 429 });
    }

    const form = await req.formData();
    const kind = String(form.get("kind") || "text");
    const body = String(form.get("body") || "").trim().slice(0, MAX_REPLY_CHARS);

    if (kind === "text") {
      if (!body) {
        return NextResponse.json({ error: ADMIN_COPY.messages.replyEmpty }, { status: 400 });
      }
      await addReply(tenant.id, { kind: "text", body, mediaId: null });
      return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    }

    if (kind !== "voice") {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyEmpty }, { status: 400 });
    }

    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyEmpty }, { status: 400 });
    }
    if (file.size > MAX_REPLY_AUDIO_BYTES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyTooLong }, { status: 413 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.byteLength !== file.size) {
      return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 400 });
    }

    const detected = detectAudioMime(buffer, file.type);
    if (!detected) {
      return NextResponse.json({ error: ADMIN_COPY.messages.notAnAudio }, { status: 400 });
    }

    if ((await replyMediaBytes(tenant.id)) + buffer.byteLength > MAX_TENANT_REPLY_BYTES) {
      return NextResponse.json({ error: ADMIN_COPY.messages.replyFull }, { status: 429 });
    }

    const media = await insertMedia(tenant.id, buffer, detected.mimeType, detected.ext);
    await addReply(tenant.id, { kind: "voice", body, mediaId: media.id });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[tenant-reply] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.replyFailed }, { status: 500 });
  }
}
