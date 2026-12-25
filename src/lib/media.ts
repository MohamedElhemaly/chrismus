import crypto from "crypto";
import { and, eq, inArray, notInArray, sql } from "drizzle-orm";
import { del, put } from "@vercel/blob";
import { getDb } from "@/lib/db";
import {
  mediaAssets,
  tenantPages,
  tenantPhotos,
  tenantReplies,
  tenantStorySlides,
  tenantTreeOrnaments,
  tenants,
} from "@/lib/schema";
import type { TenantId } from "@/lib/repo";
import type { TenantStatus } from "@/lib/types";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_TENANT_MEDIA_BYTES = 20 * 1024 * 1024; // 20 MB per tenant
export const MAX_REPLY_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB, ~60 s of opus
export const MAX_TENANT_REPLY_BYTES = 40 * 1024 * 1024; // 40 MB of visitor voice notes
export const MAX_TENANT_REPLIES = 200;

const BLOB_URL_PREFIX = "blob::";

export function hasBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function getStorageProvider(): "vercel-blob" | "database" {
  return hasBlobStorage() ? "vercel-blob" : "database";
}

export function detectImageMime(
  buf: Buffer
): { mimeType: string; ext: string } | null {
  if (buf.byteLength < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { mimeType: "image/png", ext: "png" };
  }
  // WebP: RIFF .... WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }
  return null;
}

export function detectAudioMime(
  buf: Buffer,
  declaredMime: string
): { mimeType: string; ext: string } | null {
  if (buf.byteLength < 12) return null;
  // MP3 (ID3 tag or MPEG frame sync)
  if (
    buf.subarray(0, 3).toString("ascii") === "ID3" ||
    (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  ) {
    return { mimeType: "audio/mpeg", ext: "mp3" };
  }
  // WAV: RIFF .... WAVE
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WAVE"
  ) {
    return { mimeType: "audio/wav", ext: "wav" };
  }
  // OGG: OggS
  if (buf.subarray(0, 4).toString("ascii") === "OggS") {
    return { mimeType: "audio/ogg", ext: "ogg" };
  }
  // MP4 / M4A: .... ftyp
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    return { mimeType: "audio/mp4", ext: "m4a" };
  }
  // AAC ADTS frame sync (0xFFF0)
  if (buf[0] === 0xff && (buf[1] & 0xf6) === 0xf0) {
    return { mimeType: "audio/aac", ext: "aac" };
  }
  // WebM / Matroska (browser MediaRecorder in Chrome and Android)
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return { mimeType: "audio/webm", ext: "webm" };
  }
  void declaredMime;
  return null;
}

export async function replyMediaBytes(tenantId: TenantId): Promise<number> {
  const db = getDb();
  const rows = await db
    .select({ mediaId: tenantReplies.mediaId })
    .from(tenantReplies)
    .where(eq(tenantReplies.tenantId, tenantId));
  const ids = rows.map((row) => row.mediaId).filter((id): id is string => Boolean(id));
  if (ids.length === 0) return 0;
  const res = await db
    .select({ total: sql<number>`COALESCE(SUM(${mediaAssets.sizeBytes}), 0)` })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.tenantId, tenantId), inArray(mediaAssets.id, ids)));
  return Number(res[0]?.total ?? 0);
}

export async function tenantMediaBytes(tenantId: TenantId): Promise<number> {
  const db = getDb();
  const replyRows = await db
    .select({ mediaId: tenantReplies.mediaId })
    .from(tenantReplies)
    .where(eq(tenantReplies.tenantId, tenantId));
  const excluded = replyRows
    .map((row) => row.mediaId)
    .filter((id): id is string => Boolean(id));

  const res = await db
    .select({ total: sql<number>`COALESCE(SUM(${mediaAssets.sizeBytes}), 0)` })
    .from(mediaAssets)
    .where(
      excluded.length > 0
        ? and(eq(mediaAssets.tenantId, tenantId), notInArray(mediaAssets.id, excluded))
        : eq(mediaAssets.tenantId, tenantId)
    );
  return Number(res[0]?.total ?? 0);
}

export async function insertMedia(
  tenantId: TenantId,
  buffer: Buffer,
  mimeType: string,
  ext: string
): Promise<{ id: string; url: string; sizeBytes: number }> {
  const db = getDb();
  const id = crypto.randomUUID();
  const safeFilename = `${id}.${ext}`;
  const now = new Date().toISOString();

  if (hasBlobStorage()) {
    const blob = await put(`t/${tenantId}/${safeFilename}`, buffer, {
      access: "public",
      contentType: mimeType,
      addRandomSuffix: false,
    });
    await db.insert(mediaAssets).values({
      id,
      tenantId,
      mimeType,
      filename: safeFilename,
      sizeBytes: buffer.byteLength,
      dataBase64: `${BLOB_URL_PREFIX}${blob.url}`,
      createdAt: now,
    });
    return { id, url: `/api/media/${id}`, sizeBytes: buffer.byteLength };
  }

  await db.insert(mediaAssets).values({
    id,
    tenantId,
    mimeType,
    filename: safeFilename,
    sizeBytes: buffer.byteLength,
    dataBase64: buffer.toString("base64"),
    createdAt: now,
  });

  return { id, url: `/api/media/${id}`, sizeBytes: buffer.byteLength };
}

export async function getMediaForTenant(
  tenantId: TenantId,
  mediaId: string
): Promise<{
  id: string;
  mimeType: string;
  sizeBytes: number;
  isBlob: boolean;
  blobUrl: string | null;
  buffer: Buffer | null;
} | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, mediaId), eq(mediaAssets.tenantId, tenantId)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.dataBase64.startsWith(BLOB_URL_PREFIX)) {
    return {
      id: row.id,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      isBlob: true,
      blobUrl: row.dataBase64.slice(BLOB_URL_PREFIX.length),
      buffer: null,
    };
  }
  return {
    id: row.id,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    isBlob: false,
    blobUrl: null,
    buffer: Buffer.from(row.dataBase64, "base64"),
  };
}

// Public media route lookup: resolves asset + owner tenant + live status together.
export async function getPublicMediaById(mediaId: string): Promise<{
  id: string;
  tenantId: string;
  tenantStatus: TenantStatus;
  mimeType: string;
  sizeBytes: number;
  isBlob: boolean;
  blobUrl: string | null;
  buffer: Buffer | null;
} | null> {
  const db = getDb();
  const rows = await db
    .select({
      id: mediaAssets.id,
      tenantId: mediaAssets.tenantId,
      mimeType: mediaAssets.mimeType,
      sizeBytes: mediaAssets.sizeBytes,
      dataBase64: mediaAssets.dataBase64,
      tenantStatus: tenants.status,
    })
    .from(mediaAssets)
    .innerJoin(tenants, eq(mediaAssets.tenantId, tenants.id))
    .where(eq(mediaAssets.id, mediaId))
    .limit(1);

  const row = rows[0];
  if (!row || !row.tenantId) return null;
  if (row.tenantStatus !== "live") return null;

  if (row.dataBase64.startsWith(BLOB_URL_PREFIX)) {
    return {
      id: row.id,
      tenantId: row.tenantId,
      tenantStatus: row.tenantStatus as TenantStatus,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      isBlob: true,
      blobUrl: row.dataBase64.slice(BLOB_URL_PREFIX.length),
      buffer: null,
    };
  }
  return {
    id: row.id,
    tenantId: row.tenantId,
    tenantStatus: row.tenantStatus as TenantStatus,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    isBlob: false,
    blobUrl: null,
    buffer: Buffer.from(row.dataBase64, "base64"),
  };
}

export async function deleteMedia(tenantId: TenantId, mediaId: string): Promise<void> {
  const db = getDb();
  // Ensure asset is no longer referenced by any photo slot or audio field of this tenant
  const photoRef = await db
    .select({ slot: tenantPhotos.slot })
    .from(tenantPhotos)
    .where(and(eq(tenantPhotos.tenantId, tenantId), eq(tenantPhotos.mediaId, mediaId)))
    .limit(1);
  if (photoRef.length > 0) return;

  const slideRef = await db
    .select({ id: tenantStorySlides.id })
    .from(tenantStorySlides)
    .where(and(eq(tenantStorySlides.tenantId, tenantId), eq(tenantStorySlides.mediaId, mediaId)))
    .limit(1);
  if (slideRef.length > 0) return;

  const replyRef = await db
    .select({ id: tenantReplies.id })
    .from(tenantReplies)
    .where(and(eq(tenantReplies.tenantId, tenantId), eq(tenantReplies.mediaId, mediaId)))
    .limit(1);
  if (replyRef.length > 0) return;

  const ornamentRef = await db
    .select({ position: tenantTreeOrnaments.position })
    .from(tenantTreeOrnaments)
    .where(
      and(
        eq(tenantTreeOrnaments.tenantId, tenantId),
        eq(tenantTreeOrnaments.mediaId, mediaId)
      )
    )
    .limit(1);
  if (ornamentRef.length > 0) return;

  const mediaUrl = `/api/media/${mediaId}`;
  const pageRef = await db
    .select({ voiceUrl: tenantPages.voiceUrl, musicUrl: tenantPages.musicUrl })
    .from(tenantPages)
    .where(eq(tenantPages.tenantId, tenantId))
    .limit(1);
  if (pageRef[0] && (pageRef[0].voiceUrl === mediaUrl || pageRef[0].musicUrl === mediaUrl)) {
    return;
  }

  const existing = await db
    .select({ dataBase64: mediaAssets.dataBase64 })
    .from(mediaAssets)
    .where(and(eq(mediaAssets.id, mediaId), eq(mediaAssets.tenantId, tenantId)))
    .limit(1);

  if (existing[0]?.dataBase64.startsWith(BLOB_URL_PREFIX) && hasBlobStorage()) {
    const blobUrl = existing[0].dataBase64.slice(BLOB_URL_PREFIX.length);
    try {
      await del(blobUrl);
    } catch (err) {
      console.error("[media] Failed to delete blob:", err);
    }
  }

  await db
    .delete(mediaAssets)
    .where(and(eq(mediaAssets.id, mediaId), eq(mediaAssets.tenantId, tenantId)));
}

// Owner-only helper used strictly when deleting an entire tenant
export async function deleteAllTenantMedia(
  tenantId: TenantId
): Promise<{ mediaCount: number; bytes: number }> {
  const db = getDb();
  const rows = await db
    .select({
      id: mediaAssets.id,
      sizeBytes: mediaAssets.sizeBytes,
      dataBase64: mediaAssets.dataBase64,
    })
    .from(mediaAssets)
    .where(eq(mediaAssets.tenantId, tenantId));

  let bytes = 0;
  const blobUrls: string[] = [];
  for (const row of rows) {
    bytes += Number(row.sizeBytes || 0);
    if (row.dataBase64.startsWith(BLOB_URL_PREFIX)) {
      blobUrls.push(row.dataBase64.slice(BLOB_URL_PREFIX.length));
    }
  }

  if (blobUrls.length > 0 && hasBlobStorage()) {
    try {
      await del(blobUrls);
    } catch (err) {
      console.error("[media] Failed to delete tenant blobs:", err);
    }
  }

  await db.delete(mediaAssets).where(eq(mediaAssets.tenantId, tenantId));
  return { mediaCount: rows.length, bytes };
}

export function extractMediaIdFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = /^\/api\/media\/([a-f0-9-]+)$/i.exec(url.trim());
  return m ? m[1] : null;
}
