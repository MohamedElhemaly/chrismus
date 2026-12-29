import crypto from "crypto";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  mediaAssets,
  rateLimits,
  tenantAdmins,
  tenantPages,
  tenantPhotos,
  tenantReplies,
  tenantStorySlides,
  tenantTreeOrnaments,
  tenants,
} from "@/lib/schema";
import { generateRandomPassword, hashPassword } from "@/lib/auth";
import { SEED_COPY } from "@/lib/copy";
import { deleteAllTenantMedia, deleteMedia, extractMediaIdFromUrl, getStorageProvider, MAX_TENANT_MEDIA_BYTES, tenantMediaBytes } from "@/lib/media";
import {
  DEFAULT_PHOTO_CAPTIONS,
  DEMO_PHOTO_URLS,
  MAX_ORNAMENT_CAPTION,
  MAX_ORNAMENT_DATE,
  MAX_REPLY_CHARS,
  MAX_STORY_CAPTION,
  MAX_STORY_SLIDES,
  PHOTO_SLOTS,
  RESERVED_SLUGS,
  SLUG_REGEX,
  STORY_BG_COLORS,
  TREE_ORNAMENT_COUNT,
  type AdminPayload,
  type AdminPhotoInfo,
  type AudioSlot,
  type DateCard,
  type PhotoSlot,
  type PublicPayload,
  type PublicPhoto,
  type ReplyItem,
  type StoryBgColor,
  type StorySlide,
  type StorySlideKind,
  type TenantStatus,
  type TenantSummary,
  type TreeOrnament,
} from "@/lib/types";

export type TenantId = string & { readonly __tenantId: unique symbol };

export function asTenantId(id: string): TenantId {
  return id as TenantId;
}

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug) && !RESERVED_SLUGS.has(slug);
}

export interface TenantRow {
  id: TenantId;
  slug: string;
  displayName: string;
  status: TenantStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRow {
  id: string;
  tenantId: TenantId;
  username: string;
  passwordHash: string;
  sessionEpoch: number;
  failedCount: number;
  lockedUntil: string | null;
  lastLoginAt: string | null;
}

export interface PagePatch {
  gatePasswordHash?: string;
  gateHint?: string;
  yearText?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  fromName?: string;
  toName?: string;
  togetherSince?: string;
  letterTitle?: string;
  letterBody?: string;
  treeTitle?: string;
  treeSubtitle?: string;
  counterTitle?: string;
  counterSubtitle?: string;
  datesTitle?: string;
  dates?: DateCard[];
  tags?: string[];
  counterTargetAt?: string | null;
  counterTargetLabel?: string;
  closingTitle?: string;
  closingBody?: string;
  messages?: string[];
  reasons?: string[];
  lyrics?: string[];
}

function parseDates(raw: string): DateCard[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, 3)
      .map((item) => ({
        title: typeof item?.title === "string" ? item.title : "",
        date: typeof item?.date === "string" ? item.date : "",
      }));
  } catch {
    return [];
  }
}

function parseTags(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, 5)
      .map((t) => (typeof t === "string" ? t : ""));
  } catch {
    return [];
  }
}

function parseStringList(raw: string, max: number, maxLength: number): string[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim().slice(0, maxLength))
      .filter(Boolean)
      .slice(0, max);
  } catch {
    return [];
  }
}

function mapPublicSlides(rows: Array<typeof tenantStorySlides.$inferSelect>): StorySlide[] {
  const out: StorySlide[] = [];
  for (const row of rows) {
    const bgColor = (STORY_BG_COLORS as readonly string[]).includes(row.bgColor)
      ? (row.bgColor as StoryBgColor)
      : "wine";
    if (row.kind === "text") {
      if (!row.caption.trim()) continue;
      out.push({ id: row.id, kind: "text", imageUrl: null, caption: row.caption, bgColor });
    } else {
      if (!row.mediaId) continue;
      out.push({
        id: row.id,
        kind: "photo",
        imageUrl: `/api/media/${row.mediaId}`,
        caption: row.caption,
        bgColor,
      });
    }
  }
  return out.slice(0, MAX_STORY_SLIDES);
}

function mapTreeOrnaments(
  rows: Array<typeof tenantTreeOrnaments.$inferSelect>
): TreeOrnament[] {
  const byPosition = new Map(rows.map((row) => [row.position, row]));
  return Array.from({ length: TREE_ORNAMENT_COUNT }, (_, position) => {
    const row = byPosition.get(position);
    return {
      position,
      imageUrl: row?.mediaId ? `/api/media/${row.mediaId}` : null,
      caption: row?.caption ?? "",
      dateLabel: row?.dateLabel ?? "",
    };
  });
}

function splitParagraphs(body: string): string[] {
  return body
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 6);
}

// ============================================================
// TENANT-SCOPED QUERIES (every query filters by tenant_id)
// ============================================================

export async function getTenantBySlug(slug: string): Promise<TenantRow | null> {
  if (!isValidSlug(slug)) return null;
  const db = getDb();
  const rows = await db
    .select()
    .from(tenants)
    .where(eq(tenants.slug, slug))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: asTenantId(row.id),
    slug: row.slug,
    displayName: row.displayName,
    status: row.status as TenantStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getTenantSlugById(tenantId: TenantId): Promise<string | null> {
  const db = getDb();
  const rows = await db
    .select({ slug: tenants.slug })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);
  return rows[0]?.slug ?? null;
}

export async function getGatePasswordHash(tenantId: TenantId): Promise<string | null> {
  const db = getDb();
  const rows = await db
    .select({ hash: tenantPages.gatePasswordHash })
    .from(tenantPages)
    .where(eq(tenantPages.tenantId, tenantId))
    .limit(1);
  return rows[0]?.hash ?? null;
}

export async function getGateInfo(tenantId: TenantId) {
  const db = getDb();
  const [pageRows, photoRows] = await Promise.all([
    db
      .select({
        yearText: tenantPages.yearText,
        heroTitle: tenantPages.heroTitle,
        heroSubtitle: tenantPages.heroSubtitle,
        gateHint: tenantPages.gateHint,
      })
      .from(tenantPages)
      .where(eq(tenantPages.tenantId, tenantId))
      .limit(1),
    db
      .select({ mediaId: tenantPhotos.mediaId })
      .from(tenantPhotos)
      .where(and(eq(tenantPhotos.tenantId, tenantId), eq(tenantPhotos.slot, "gate")))
      .limit(1),
  ]);

  const page = pageRows[0];
  if (!page) return null;
  const gatePhotoUrl = photoRows[0]?.mediaId
    ? `/api/media/${photoRows[0].mediaId}`
    : DEMO_PHOTO_URLS.gate;

  return {
    yearText: page.yearText,
    heroTitle: page.heroTitle,
    heroSubtitle: page.heroSubtitle,
    gateHint: page.gateHint,
    gatePhotoUrl,
  };
}

export async function getPublicPayload(tenantId: TenantId): Promise<PublicPayload> {
  const db = getDb();
  const [pageRows, photoRows, slideRows, ornamentRows] = await Promise.all([
    db.select().from(tenantPages).where(eq(tenantPages.tenantId, tenantId)).limit(1),
    db.select().from(tenantPhotos).where(eq(tenantPhotos.tenantId, tenantId)),
    db
      .select()
      .from(tenantStorySlides)
      .where(eq(tenantStorySlides.tenantId, tenantId))
      .orderBy(asc(tenantStorySlides.position), asc(tenantStorySlides.createdAt)),
    db.select().from(tenantTreeOrnaments).where(eq(tenantTreeOrnaments.tenantId, tenantId)),
  ]);

  const page = pageRows[0];
  if (!page) {
    throw new Error("TENANT_PAGE_MISSING");
  }

  const photoMap = new Map(photoRows.map((p) => [p.slot as PhotoSlot, p]));
  const photos = {} as Record<PhotoSlot, PublicPhoto>;
  for (const slot of PHOTO_SLOTS) {
    const row = photoMap.get(slot);
    if (row) {
      photos[slot] = {
        url: `/api/media/${row.mediaId}`,
        caption: row.caption,
        isPlaceholder: false,
      };
    } else {
      photos[slot] = {
        url: DEMO_PHOTO_URLS[slot],
        caption: DEFAULT_PHOTO_CAPTIONS[slot],
        isPlaceholder: true,
      };
    }
  }

  return {
    gate: {
      yearText: page.yearText,
      heroTitle: page.heroTitle,
      heroSubtitle: page.heroSubtitle,
      gateHint: page.gateHint,
      gatePhotoUrl: photos.gate.url,
    },
    fromName: page.fromName,
    toName: page.toName,
    togetherSince: page.togetherSince,
    letterTitle: page.letterTitle,
    letterParagraphs: splitParagraphs(page.letterBody),
    treeTitle: page.treeTitle,
    treeSubtitle: page.treeSubtitle,
    counterTitle: page.counterTitle,
    counterSubtitle: page.counterSubtitle,
    datesTitle: page.datesTitle,
    dates: parseDates(page.datesJson),
    tags: parseTags(page.tagsJson),
    photos,
    voiceUrl: page.voiceUrl || null,
    musicUrl: page.musicUrl || null,
    storySlides: mapPublicSlides(slideRows),
    treeOrnaments: mapTreeOrnaments(ornamentRows),
    closing: {
      title: page.closingTitle,
      body: page.closingBody,
    },
    counter: {
      targetAt: page.counterTargetAt || null,
      label: page.counterTargetLabel,
    },
    messages: parseStringList(page.messagesJson, 3, 140),
    reasons: parseStringList(page.reasonsJson, 7, 90),
    lyrics: parseStringList(page.lyricsJson, 4, 90),
  };
}

export async function getAdminPayload(tenantId: TenantId): Promise<AdminPayload> {
  const db = getDb();
  const [tenantRows, pageRows, photoRows, slideRows, ornamentRows, unread, bytes] =
    await Promise.all([
      db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1),
      db.select().from(tenantPages).where(eq(tenantPages.tenantId, tenantId)).limit(1),
      db.select().from(tenantPhotos).where(eq(tenantPhotos.tenantId, tenantId)),
      db
        .select()
        .from(tenantStorySlides)
        .where(eq(tenantStorySlides.tenantId, tenantId))
        .orderBy(asc(tenantStorySlides.position), asc(tenantStorySlides.createdAt)),
      db.select().from(tenantTreeOrnaments).where(eq(tenantTreeOrnaments.tenantId, tenantId)),
      replyUnreadCount(tenantId),
      tenantMediaBytes(tenantId),
    ]);

  const tenant = tenantRows[0];
  const page = pageRows[0];
  if (!tenant || !page) {
    throw new Error("TENANT_MISSING");
  }

  const photoMap = new Map(photoRows.map((p) => [p.slot as PhotoSlot, p]));
  const photos = {} as Record<PhotoSlot, AdminPhotoInfo>;
  for (const slot of PHOTO_SLOTS) {
    const row = photoMap.get(slot);
    if (row) {
      photos[slot] = {
        slot,
        mediaId: row.mediaId,
        url: `/api/media/${row.mediaId}`,
        caption: row.caption,
        isPlaceholder: false,
      };
    } else {
      photos[slot] = {
        slot,
        mediaId: null,
        url: DEMO_PHOTO_URLS[slot],
        caption: DEFAULT_PHOTO_CAPTIONS[slot],
        isPlaceholder: true,
      };
    }
  }

  return {
    tenant: {
      slug: tenant.slug,
      displayName: tenant.displayName,
      status: tenant.status as TenantStatus,
    },
    page: {
      gateHint: page.gateHint,
      yearText: page.yearText,
      heroTitle: page.heroTitle,
      heroSubtitle: page.heroSubtitle,
      fromName: page.fromName,
      toName: page.toName,
      togetherSince: page.togetherSince,
      letterTitle: page.letterTitle,
      letterBody: page.letterBody,
      treeTitle: page.treeTitle,
      treeSubtitle: page.treeSubtitle,
      counterTitle: page.counterTitle,
      counterSubtitle: page.counterSubtitle,
      datesTitle: page.datesTitle,
      dates: parseDates(page.datesJson),
      tags: parseTags(page.tagsJson),
      voiceUrl: page.voiceUrl || null,
      musicUrl: page.musicUrl || null,
      counterTargetAt: page.counterTargetAt || "",
      counterTargetLabel: page.counterTargetLabel,
      closingTitle: page.closingTitle,
      closingBody: page.closingBody,
      messages: parseStringList(page.messagesJson, 3, 140),
      reasons: parseStringList(page.reasonsJson, 7, 90),
      lyrics: parseStringList(page.lyricsJson, 4, 90),
      updatedAt: page.updatedAt,
    },
    photos,
    storySlides: slideRows.map((row) => ({
      id: row.id,
      kind: row.kind === "text" ? "text" : "photo",
      imageUrl: row.mediaId ? `/api/media/${row.mediaId}` : null,
      mediaId: row.mediaId,
      caption: row.caption,
      bgColor: (STORY_BG_COLORS as readonly string[]).includes(row.bgColor)
        ? (row.bgColor as StoryBgColor)
        : "wine",
      position: row.position,
    })),
    treeOrnaments: (() => {
      const byPosition = new Map(ornamentRows.map((row) => [row.position, row]));
      return Array.from({ length: TREE_ORNAMENT_COUNT }, (_, position) => {
        const row = byPosition.get(position);
        return {
          position,
          mediaId: row?.mediaId ?? null,
          imageUrl: row?.mediaId ? `/api/media/${row.mediaId}` : null,
          caption: row?.caption ?? "",
          dateLabel: row?.dateLabel ?? "",
        };
      });
    })(),
    replyUnreadCount: unread,
    mediaBytes: bytes,
    mediaQuotaBytes: MAX_TENANT_MEDIA_BYTES,
    storageProvider: getStorageProvider(),
  };
}

export async function updatePage(
  tenantId: TenantId,
  patch: PagePatch
): Promise<AdminPayload> {
  const db = getDb();
  const now = new Date().toISOString();
  const updates: Partial<typeof tenantPages.$inferInsert> = {
    updatedAt: now,
  };

  if (patch.gatePasswordHash !== undefined) updates.gatePasswordHash = patch.gatePasswordHash;
  if (patch.gateHint !== undefined) updates.gateHint = patch.gateHint;
  if (patch.yearText !== undefined) updates.yearText = patch.yearText;
  if (patch.heroTitle !== undefined) updates.heroTitle = patch.heroTitle;
  if (patch.heroSubtitle !== undefined) updates.heroSubtitle = patch.heroSubtitle;
  if (patch.fromName !== undefined) updates.fromName = patch.fromName;
  if (patch.toName !== undefined) updates.toName = patch.toName;
  if (patch.togetherSince !== undefined) updates.togetherSince = patch.togetherSince;
  if (patch.letterTitle !== undefined) updates.letterTitle = patch.letterTitle;
  if (patch.letterBody !== undefined) updates.letterBody = patch.letterBody;
  if (patch.treeTitle !== undefined) updates.treeTitle = patch.treeTitle;
  if (patch.treeSubtitle !== undefined) updates.treeSubtitle = patch.treeSubtitle;
  if (patch.counterTitle !== undefined) updates.counterTitle = patch.counterTitle;
  if (patch.counterSubtitle !== undefined) updates.counterSubtitle = patch.counterSubtitle;
  if (patch.datesTitle !== undefined) updates.datesTitle = patch.datesTitle;
  if (patch.dates !== undefined) updates.datesJson = JSON.stringify(patch.dates.slice(0, 3));
  if (patch.tags !== undefined) updates.tagsJson = JSON.stringify(patch.tags.slice(0, 5));
  if (patch.counterTargetAt !== undefined) updates.counterTargetAt = patch.counterTargetAt;
  if (patch.counterTargetLabel !== undefined) updates.counterTargetLabel = patch.counterTargetLabel;
  if (patch.closingTitle !== undefined) updates.closingTitle = patch.closingTitle;
  if (patch.closingBody !== undefined) updates.closingBody = patch.closingBody;
  if (patch.messages !== undefined) updates.messagesJson = JSON.stringify(patch.messages.slice(0, 3));
  if (patch.reasons !== undefined) updates.reasonsJson = JSON.stringify(patch.reasons.slice(0, 7));
  if (patch.lyrics !== undefined) updates.lyricsJson = JSON.stringify(patch.lyrics.slice(0, 4));

  await db
    .update(tenantPages)
    .set(updates)
    .where(eq(tenantPages.tenantId, tenantId));

  return getAdminPayload(tenantId);
}

export async function replacePhoto(
  tenantId: TenantId,
  slot: PhotoSlot,
  mediaId: string,
  caption: string
): Promise<AdminPayload> {
  const db = getDb();
  const now = new Date().toISOString();

  const existing = await db
    .select({ mediaId: tenantPhotos.mediaId })
    .from(tenantPhotos)
    .where(and(eq(tenantPhotos.tenantId, tenantId), eq(tenantPhotos.slot, slot)))
    .limit(1);

  const oldMediaId = existing[0]?.mediaId ?? null;

  await db
    .insert(tenantPhotos)
    .values({ tenantId, slot, mediaId, caption, updatedAt: now })
    .onConflictDoUpdate({
      target: [tenantPhotos.tenantId, tenantPhotos.slot],
      set: { mediaId, caption, updatedAt: now },
    });

  await db
    .update(tenantPages)
    .set({ updatedAt: now })
    .where(eq(tenantPages.tenantId, tenantId));

  if (oldMediaId && oldMediaId !== mediaId) {
    await deleteMedia(tenantId, oldMediaId);
  }

  return getAdminPayload(tenantId);
}

export async function updatePhotoCaption(
  tenantId: TenantId,
  slot: PhotoSlot,
  caption: string
): Promise<AdminPayload> {
  const db = getDb();
  const now = new Date().toISOString();
  await db
    .update(tenantPhotos)
    .set({ caption, updatedAt: now })
    .where(and(eq(tenantPhotos.tenantId, tenantId), eq(tenantPhotos.slot, slot)));
  await db
    .update(tenantPages)
    .set({ updatedAt: now })
    .where(eq(tenantPages.tenantId, tenantId));
  return getAdminPayload(tenantId);
}

export async function removePhoto(
  tenantId: TenantId,
  slot: PhotoSlot
): Promise<AdminPayload> {
  const db = getDb();
  const now = new Date().toISOString();

  const existing = await db
    .select({ mediaId: tenantPhotos.mediaId })
    .from(tenantPhotos)
    .where(and(eq(tenantPhotos.tenantId, tenantId), eq(tenantPhotos.slot, slot)))
    .limit(1);

  const oldMediaId = existing[0]?.mediaId ?? null;

  await db
    .delete(tenantPhotos)
    .where(and(eq(tenantPhotos.tenantId, tenantId), eq(tenantPhotos.slot, slot)));

  await db
    .update(tenantPages)
    .set({ updatedAt: now })
    .where(eq(tenantPages.tenantId, tenantId));

  if (oldMediaId) {
    await deleteMedia(tenantId, oldMediaId);
  }

  return getAdminPayload(tenantId);
}

export async function replaceAudio(
  tenantId: TenantId,
  slot: AudioSlot,
  newUrl: string | null
): Promise<AdminPayload> {
  const db = getDb();
  const now = new Date().toISOString();

  const existing = await db
    .select({ voiceUrl: tenantPages.voiceUrl, musicUrl: tenantPages.musicUrl })
    .from(tenantPages)
    .where(eq(tenantPages.tenantId, tenantId))
    .limit(1);

  const oldUrl = slot === "voice" ? existing[0]?.voiceUrl : existing[0]?.musicUrl;
  const oldMediaId = extractMediaIdFromUrl(oldUrl);

  await db
    .update(tenantPages)
    .set(
      slot === "voice"
        ? { voiceUrl: newUrl, updatedAt: now }
        : { musicUrl: newUrl, updatedAt: now }
    )
    .where(eq(tenantPages.tenantId, tenantId));

  if (oldMediaId && oldUrl !== newUrl) {
    await deleteMedia(tenantId, oldMediaId);
  }

  return getAdminPayload(tenantId);
}

// ---------- STORY SLIDES ----------

async function renumberStorySlides(tenantId: TenantId): Promise<void> {
  const db = getDb();
  const rows = await db
    .select({ id: tenantStorySlides.id })
    .from(tenantStorySlides)
    .where(eq(tenantStorySlides.tenantId, tenantId))
    .orderBy(asc(tenantStorySlides.position), asc(tenantStorySlides.createdAt));
  const now = new Date().toISOString();
  for (let i = 0; i < rows.length; i++) {
    await db
      .update(tenantStorySlides)
      .set({ position: i, updatedAt: now })
      .where(
        and(
          eq(tenantStorySlides.tenantId, tenantId),
          eq(tenantStorySlides.id, rows[i].id)
        )
      );
  }
}

export async function addStorySlide(
  tenantId: TenantId,
  input: { kind: StorySlideKind; mediaId: string | null; caption: string; bgColor: StoryBgColor }
): Promise<AdminPayload> {
  const db = getDb();
  const existing = await db
    .select({ position: tenantStorySlides.position })
    .from(tenantStorySlides)
    .where(eq(tenantStorySlides.tenantId, tenantId));
  if (existing.length >= MAX_STORY_SLIDES) throw new Error("STORY_FULL");
  const now = new Date().toISOString();
  await db.insert(tenantStorySlides).values({
    id: crypto.randomUUID(),
    tenantId,
    position: existing.reduce((max, row) => Math.max(max, row.position), -1) + 1,
    kind: input.kind,
    mediaId: input.mediaId,
    caption: input.caption.trim().slice(0, MAX_STORY_CAPTION),
    bgColor: input.bgColor,
    createdAt: now,
    updatedAt: now,
  });
  await db.update(tenantPages).set({ updatedAt: now }).where(eq(tenantPages.tenantId, tenantId));
  return getAdminPayload(tenantId);
}

export async function updateStorySlide(
  tenantId: TenantId,
  id: string,
  patch: { caption?: string; bgColor?: StoryBgColor }
): Promise<AdminPayload> {
  const db = getDb();
  const updates: Partial<typeof tenantStorySlides.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (patch.caption !== undefined) updates.caption = patch.caption.trim().slice(0, MAX_STORY_CAPTION);
  if (patch.bgColor !== undefined) updates.bgColor = patch.bgColor;
  await db
    .update(tenantStorySlides)
    .set(updates)
    .where(and(eq(tenantStorySlides.tenantId, tenantId), eq(tenantStorySlides.id, id)));
  return getAdminPayload(tenantId);
}

export async function replaceStorySlideMedia(
  tenantId: TenantId,
  id: string,
  mediaId: string
): Promise<AdminPayload> {
  const db = getDb();
  const existing = (
    await db
      .select({ mediaId: tenantStorySlides.mediaId })
      .from(tenantStorySlides)
      .where(and(eq(tenantStorySlides.tenantId, tenantId), eq(tenantStorySlides.id, id)))
      .limit(1)
  )[0];
  if (!existing) throw new Error("STORY_NOT_FOUND");
  const now = new Date().toISOString();
  await db
    .update(tenantStorySlides)
    .set({ kind: "photo", mediaId, updatedAt: now })
    .where(and(eq(tenantStorySlides.tenantId, tenantId), eq(tenantStorySlides.id, id)));
  await db.update(tenantPages).set({ updatedAt: now }).where(eq(tenantPages.tenantId, tenantId));
  if (existing.mediaId && existing.mediaId !== mediaId) {
    await deleteMedia(tenantId, existing.mediaId);
  }
  return getAdminPayload(tenantId);
}

export async function reorderStorySlides(
  tenantId: TenantId,
  orderedIds: string[]
): Promise<AdminPayload> {
  const db = getDb();
  const rows = await db
    .select({ id: tenantStorySlides.id })
    .from(tenantStorySlides)
    .where(eq(tenantStorySlides.tenantId, tenantId))
    .orderBy(asc(tenantStorySlides.position), asc(tenantStorySlides.createdAt));
  const owned = new Set(rows.map((row) => row.id));
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const id of orderedIds) {
    if (!owned.has(id) || seen.has(id)) continue;
    seen.add(id);
    ordered.push(id);
  }
  for (const row of rows) if (!seen.has(row.id)) ordered.push(row.id);

  const now = new Date().toISOString();
  for (let i = 0; i < ordered.length; i++) {
    await db
      .update(tenantStorySlides)
      .set({ position: i, updatedAt: now })
      .where(
        and(
          eq(tenantStorySlides.tenantId, tenantId),
          eq(tenantStorySlides.id, ordered[i])
        )
      );
  }
  await db.update(tenantPages).set({ updatedAt: now }).where(eq(tenantPages.tenantId, tenantId));
  return getAdminPayload(tenantId);
}

export async function deleteStorySlide(tenantId: TenantId, id: string): Promise<AdminPayload> {
  const db = getDb();
  const row = (
    await db
      .select({ mediaId: tenantStorySlides.mediaId })
      .from(tenantStorySlides)
      .where(and(eq(tenantStorySlides.tenantId, tenantId), eq(tenantStorySlides.id, id)))
      .limit(1)
  )[0];
  if (!row) throw new Error("STORY_NOT_FOUND");
  await db
    .delete(tenantStorySlides)
    .where(and(eq(tenantStorySlides.tenantId, tenantId), eq(tenantStorySlides.id, id)));
  await renumberStorySlides(tenantId);
  if (row.mediaId) await deleteMedia(tenantId, row.mediaId);
  await db
    .update(tenantPages)
    .set({ updatedAt: new Date().toISOString() })
    .where(eq(tenantPages.tenantId, tenantId));
  return getAdminPayload(tenantId);
}

// ---------- REPLIES ----------

export async function listReplies(tenantId: TenantId, limit = 100): Promise<ReplyItem[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(tenantReplies)
    .where(eq(tenantReplies.tenantId, tenantId))
    .orderBy(desc(tenantReplies.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    id: row.id,
    kind: row.kind === "voice" ? "voice" : "text",
    body: row.body,
    audioUrl: row.mediaId ? `/api/media/${row.mediaId}` : null,
    createdAt: row.createdAt,
    readAt: row.readAt,
  }));
}

export async function countReplies(tenantId: TenantId): Promise<number> {
  const db = getDb();
  const res = await db
    .select({ total: sql<number>`COUNT(*)` })
    .from(tenantReplies)
    .where(eq(tenantReplies.tenantId, tenantId));
  return Number(res[0]?.total ?? 0);
}

export async function replyUnreadCount(tenantId: TenantId): Promise<number> {
  const db = getDb();
  const res = await db
    .select({ total: sql<number>`COUNT(*)` })
    .from(tenantReplies)
    .where(and(eq(tenantReplies.tenantId, tenantId), isNull(tenantReplies.readAt)));
  return Number(res[0]?.total ?? 0);
}

export async function addReply(
  tenantId: TenantId,
  input: { kind: "text" | "voice"; body: string; mediaId: string | null }
): Promise<void> {
  const db = getDb();
  await db.insert(tenantReplies).values({
    id: crypto.randomUUID(),
    tenantId,
    kind: input.kind,
    body: input.body.trim().slice(0, MAX_REPLY_CHARS),
    mediaId: input.mediaId,
    createdAt: new Date().toISOString(),
    readAt: null,
  });
}

export async function markRepliesRead(
  tenantId: TenantId,
  ids?: string[]
): Promise<AdminPayload> {
  const db = getDb();
  const now = new Date().toISOString();
  const scope =
    ids && ids.length > 0
      ? and(eq(tenantReplies.tenantId, tenantId), inArray(tenantReplies.id, ids))
      : eq(tenantReplies.tenantId, tenantId);
  await db.update(tenantReplies).set({ readAt: now }).where(scope);
  return getAdminPayload(tenantId);
}

export async function deleteReply(tenantId: TenantId, id: string): Promise<AdminPayload> {
  const db = getDb();
  const row = (
    await db
      .select({ mediaId: tenantReplies.mediaId })
      .from(tenantReplies)
      .where(and(eq(tenantReplies.tenantId, tenantId), eq(tenantReplies.id, id)))
      .limit(1)
  )[0];
  if (!row) throw new Error("REPLY_NOT_FOUND");
  await db
    .delete(tenantReplies)
    .where(and(eq(tenantReplies.tenantId, tenantId), eq(tenantReplies.id, id)));
  if (row.mediaId) await deleteMedia(tenantId, row.mediaId);
  return getAdminPayload(tenantId);
}

// ---------- TREE ORNAMENTS ----------

export async function replaceTreeOrnament(
  tenantId: TenantId,
  position: number,
  mediaId: string,
  caption: string,
  dateLabel: string
): Promise<AdminPayload> {
  const db = getDb();
  if (!Number.isInteger(position) || position < 0 || position >= TREE_ORNAMENT_COUNT) {
    throw new Error("ORNAMENT_POSITION");
  }
  const now = new Date().toISOString();
  const existing = (
    await db
      .select({ mediaId: tenantTreeOrnaments.mediaId })
      .from(tenantTreeOrnaments)
      .where(
        and(
          eq(tenantTreeOrnaments.tenantId, tenantId),
          eq(tenantTreeOrnaments.position, position)
        )
      )
      .limit(1)
  )[0];
  await db
    .insert(tenantTreeOrnaments)
    .values({
      tenantId,
      position,
      mediaId,
      caption: caption.trim().slice(0, MAX_ORNAMENT_CAPTION),
      dateLabel: dateLabel.trim().slice(0, MAX_ORNAMENT_DATE),
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [tenantTreeOrnaments.tenantId, tenantTreeOrnaments.position],
      set: {
        mediaId,
        caption: caption.trim().slice(0, MAX_ORNAMENT_CAPTION),
        dateLabel: dateLabel.trim().slice(0, MAX_ORNAMENT_DATE),
        updatedAt: now,
      },
    });
  await db.update(tenantPages).set({ updatedAt: now }).where(eq(tenantPages.tenantId, tenantId));
  if (existing?.mediaId && existing.mediaId !== mediaId) {
    await deleteMedia(tenantId, existing.mediaId);
  }
  return getAdminPayload(tenantId);
}

export async function updateTreeOrnamentText(
  tenantId: TenantId,
  position: number,
  patch: { caption?: string; dateLabel?: string }
): Promise<AdminPayload> {
  const db = getDb();
  const updates: Partial<typeof tenantTreeOrnaments.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };
  if (patch.caption !== undefined) {
    updates.caption = patch.caption.trim().slice(0, MAX_ORNAMENT_CAPTION);
  }
  if (patch.dateLabel !== undefined) {
    updates.dateLabel = patch.dateLabel.trim().slice(0, MAX_ORNAMENT_DATE);
  }
  await db
    .update(tenantTreeOrnaments)
    .set(updates)
    .where(
      and(
        eq(tenantTreeOrnaments.tenantId, tenantId),
        eq(tenantTreeOrnaments.position, position)
      )
    );
  return getAdminPayload(tenantId);
}

export async function removeTreeOrnament(
  tenantId: TenantId,
  position: number
): Promise<AdminPayload> {
  const db = getDb();
  const row = (
    await db
      .select({ mediaId: tenantTreeOrnaments.mediaId })
      .from(tenantTreeOrnaments)
      .where(
        and(
          eq(tenantTreeOrnaments.tenantId, tenantId),
          eq(tenantTreeOrnaments.position, position)
        )
      )
      .limit(1)
  )[0];
  await db
    .delete(tenantTreeOrnaments)
    .where(
      and(
        eq(tenantTreeOrnaments.tenantId, tenantId),
        eq(tenantTreeOrnaments.position, position)
      )
    );
  if (row?.mediaId) await deleteMedia(tenantId, row.mediaId);
  return getAdminPayload(tenantId);
}

export async function getAdminByUsername(
  tenantId: TenantId,
  username: string
): Promise<AdminRow | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(tenantAdmins)
    .where(and(eq(tenantAdmins.tenantId, tenantId), eq(tenantAdmins.username, username)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    tenantId: asTenantId(row.tenantId),
    username: row.username,
    passwordHash: row.passwordHash,
    sessionEpoch: row.sessionEpoch,
    failedCount: row.failedCount,
    lockedUntil: row.lockedUntil,
    lastLoginAt: row.lastLoginAt,
  };
}

export async function getAdminById(
  tenantId: TenantId,
  adminId: string
): Promise<AdminRow | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(tenantAdmins)
    .where(and(eq(tenantAdmins.tenantId, tenantId), eq(tenantAdmins.id, adminId)))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: row.id,
    tenantId: asTenantId(row.tenantId),
    username: row.username,
    passwordHash: row.passwordHash,
    sessionEpoch: row.sessionEpoch,
    failedCount: row.failedCount,
    lockedUntil: row.lockedUntil,
    lastLoginAt: row.lastLoginAt,
  };
}

export async function setAdminPassword(
  tenantId: TenantId,
  adminId: string,
  newHash: string
): Promise<number> {
  const db = getDb();
  const now = new Date().toISOString();
  await db
    .update(tenantAdmins)
    .set({
      passwordHash: newHash,
      sessionEpoch: sql`${tenantAdmins.sessionEpoch} + 1`,
      failedCount: 0,
      lockedUntil: null,
      updatedAt: now,
    })
    .where(and(eq(tenantAdmins.tenantId, tenantId), eq(tenantAdmins.id, adminId)));

  const updated = await getAdminById(tenantId, adminId);
  return updated?.sessionEpoch ?? 1;
}

export async function recordLoginFailure(
  tenantId: TenantId,
  adminId: string
): Promise<void> {
  const db = getDb();
  const row = await getAdminById(tenantId, adminId);
  if (!row) return;
  const nextCount = row.failedCount + 1;
  const lockedUntil =
    nextCount >= 10 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : row.lockedUntil;
  await db
    .update(tenantAdmins)
    .set({
      failedCount: nextCount,
      lockedUntil,
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(tenantAdmins.tenantId, tenantId), eq(tenantAdmins.id, adminId)));
}

export async function clearLoginFailures(
  tenantId: TenantId,
  adminId: string
): Promise<void> {
  const db = getDb();
  const now = new Date().toISOString();
  await db
    .update(tenantAdmins)
    .set({
      failedCount: 0,
      lockedUntil: null,
      lastLoginAt: now,
      updatedAt: now,
    })
    .where(and(eq(tenantAdmins.tenantId, tenantId), eq(tenantAdmins.id, adminId)));
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  const db = getDb();
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  const rows = await db
    .select()
    .from(rateLimits)
    .where(eq(rateLimits.key, key))
    .limit(1);

  const existing = rows[0];
  if (!existing || nowMs - new Date(existing.windowStart).getTime() >= windowMs) {
    await db
      .insert(rateLimits)
      .values({ key, windowStart: nowIso, count: 1 })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: { windowStart: nowIso, count: 1 },
      });
    return true;
  }

  if (existing.count >= limit) {
    return false;
  }

  await db
    .update(rateLimits)
    .set({ count: sql`${rateLimits.count} + 1` })
    .where(eq(rateLimits.key, key));
  return true;
}

// ============================================================
// platform: owner-only, never imported by a tenant route
// ============================================================

export interface CreateTenantInput {
  slug: string;
  displayName: string;
  username: string;
  password?: string;
  gatePassword?: string;
  withReadyContent?: boolean;
  status?: TenantStatus;
}

export async function listTenants(query?: string): Promise<TenantSummary[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: tenants.id,
      slug: tenants.slug,
      displayName: tenants.displayName,
      status: tenants.status,
      createdAt: tenants.createdAt,
      tenantUpdatedAt: tenants.updatedAt,
      pageUpdatedAt: tenantPages.updatedAt,
    })
    .from(tenants)
    .leftJoin(tenantPages, eq(tenantPages.tenantId, tenants.id))
    .orderBy(desc(tenants.createdAt));

  const q = query?.trim().toLowerCase() || "";
  return rows
    .filter((r) => {
      if (!q) return true;
      return (
        r.displayName.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q)
      );
    })
    .map((r) => ({
      id: r.id,
      slug: r.slug,
      displayName: r.displayName,
      status: r.status as TenantStatus,
      createdAt: r.createdAt,
      lastEditAt:
        r.pageUpdatedAt && r.pageUpdatedAt > r.tenantUpdatedAt
          ? r.pageUpdatedAt
          : r.tenantUpdatedAt,
    }));
}

export async function countTenants(): Promise<{
  total: number;
  live: number;
  paused: number;
}> {
  const db = getDb();
  const rows = await db.select({ status: tenants.status }).from(tenants);
  let live = 0;
  let paused = 0;
  for (const r of rows) {
    if (r.status === "live") live++;
    else if (r.status === "paused") paused++;
  }
  return { total: rows.length, live, paused };
}

export async function getTenantById(tenantId: TenantId): Promise<TenantRow | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  return {
    id: asTenantId(row.id),
    slug: row.slug,
    displayName: row.displayName,
    status: row.status as TenantStatus,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function createTenant(input: CreateTenantInput): Promise<{
  tenant: TenantRow;
  admin: { id: string; username: string };
  password: string;
}> {
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    throw new Error("INVALID_SLUG");
  }

  const displayName = input.displayName.trim();
  if (displayName.length < 2 || displayName.length > 60) {
    throw new Error("INVALID_NAME");
  }

  const username = input.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
    throw new Error("INVALID_USERNAME");
  }

  const db = getDb();
  const existingSlug = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.slug, slug))
    .limit(1);
  if (existingSlug.length > 0) {
    throw new Error("SLUG_TAKEN");
  }

  const existingCount = await db
    .select({ c: sql<number>`COUNT(*)` })
    .from(tenants);
  const isFirstTenant = Number(existingCount[0]?.c ?? 0) === 0;

  const tenantId = asTenantId(crypto.randomUUID());
  const adminId = crypto.randomUUID();
  const now = new Date().toISOString();
  const adminPassword = input.password?.trim() || generateRandomPassword(20);
  const gatePassword = input.gatePassword?.trim() || SEED_COPY.gatePassword;
  if (gatePassword.length < 4 || gatePassword.length > 64) {
    throw new Error("INVALID_GATE_PASSWORD");
  }

  const withReady = input.withReadyContent !== false;
  const status: TenantStatus = input.status ?? "live";

  await db.insert(tenants).values({
    id: tenantId,
    slug,
    displayName,
    status,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(tenantAdmins).values({
    id: adminId,
    tenantId,
    username,
    passwordHash: hashPassword(adminPassword),
    sessionEpoch: 0,
    failedCount: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(tenantPages).values({
    tenantId,
    gatePasswordHash: hashPassword(gatePassword),
    gateHint: withReady ? SEED_COPY.gateHint : "",
    yearText: SEED_COPY.yearText,
    heroTitle: SEED_COPY.heroTitle,
    heroSubtitle: withReady ? SEED_COPY.heroSubtitle : "",
    fromName: withReady ? SEED_COPY.fromName : "",
    toName: "",
    togetherSince: SEED_COPY.togetherSince,
    letterTitle: SEED_COPY.letterTitle,
    letterBody: withReady ? SEED_COPY.letterBody : "",
    treeTitle: SEED_COPY.treeTitle,
    treeSubtitle: withReady ? SEED_COPY.treeSubtitle : "",
    counterTitle: SEED_COPY.counterTitle,
    counterSubtitle: withReady ? SEED_COPY.counterSubtitle : "",
    datesTitle: SEED_COPY.datesTitle,
    datesJson: JSON.stringify(withReady ? SEED_COPY.dates : []),
    tagsJson: JSON.stringify(withReady ? SEED_COPY.tags : []),
    voiceUrl: null,
    musicUrl: null,
    updatedAt: now,
  });

  // On the very first tenant only, adopt any orphan legacy media_assets rows
  if (isFirstTenant) {
    await db
      .update(mediaAssets)
      .set({ tenantId })
      .where(isNull(mediaAssets.tenantId));
  }

  return {
    tenant: { id: tenantId, slug, displayName, status, createdAt: now, updatedAt: now },
    admin: { id: adminId, username },
    password: adminPassword,
  };
}

export async function updateTenant(
  tenantId: TenantId,
  patch: { displayName?: string; slug?: string; status?: TenantStatus }
): Promise<TenantRow> {
  const db = getDb();
  const current = await getTenantById(tenantId);
  if (!current) throw new Error("TENANT_NOT_FOUND");

  const updates: Partial<typeof tenants.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };

  if (patch.displayName !== undefined) {
    const trimmed = patch.displayName.trim();
    if (trimmed.length < 2 || trimmed.length > 60) throw new Error("INVALID_NAME");
    updates.displayName = trimmed;
  }

  if (patch.slug !== undefined) {
    const slug = patch.slug.trim().toLowerCase();
    if (!isValidSlug(slug)) throw new Error("INVALID_SLUG");
    if (slug !== current.slug) {
      const taken = await db
        .select({ id: tenants.id })
        .from(tenants)
        .where(eq(tenants.slug, slug))
        .limit(1);
      if (taken.length > 0) throw new Error("SLUG_TAKEN");
      updates.slug = slug;
    }
  }

  if (patch.status !== undefined) {
    updates.status = patch.status;
  }

  await db.update(tenants).set(updates).where(eq(tenants.id, tenantId));
  return (await getTenantById(tenantId))!;
}

export async function resetAdminPassword(
  tenantId: TenantId
): Promise<{ username: string; password: string }> {
  const db = getDb();
  const admins = await db
    .select()
    .from(tenantAdmins)
    .where(eq(tenantAdmins.tenantId, tenantId))
    .limit(1);
  const admin = admins[0];
  if (!admin) throw new Error("ADMIN_NOT_FOUND");
  const newPassword = generateRandomPassword(20);
  await setAdminPassword(tenantId, admin.id, hashPassword(newPassword));
  return { username: admin.username, password: newPassword };
}

export async function deleteTenant(
  tenantId: TenantId
): Promise<{ slug: string; mediaCount: number; bytes: number }> {
  const db = getDb();
  const tenant = await getTenantById(tenantId);
  if (!tenant) throw new Error("TENANT_NOT_FOUND");

  await db.delete(tenantStorySlides).where(eq(tenantStorySlides.tenantId, tenantId));
  await db.delete(tenantReplies).where(eq(tenantReplies.tenantId, tenantId));
  await db.delete(tenantTreeOrnaments).where(eq(tenantTreeOrnaments.tenantId, tenantId));
  await db.delete(tenantPhotos).where(eq(tenantPhotos.tenantId, tenantId));
  await db.delete(tenantPages).where(eq(tenantPages.tenantId, tenantId));
  await db.delete(tenantAdmins).where(eq(tenantAdmins.tenantId, tenantId));
  const { mediaCount, bytes } = await deleteAllTenantMedia(tenantId);
  await db.delete(tenants).where(eq(tenants.id, tenantId));

  console.info(
    `[owner] Deleted tenant slug=${tenant.slug} mediaCount=${mediaCount} bytes=${bytes}`
  );
  return { slug: tenant.slug, mediaCount, bytes };
}
