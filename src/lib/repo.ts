import crypto from "crypto";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  mediaAssets,
  rateLimits,
  tenantAdmins,
  tenantPages,
  tenantPhotos,
  tenants,
} from "@/lib/schema";
import { generateRandomPassword, hashPassword } from "@/lib/auth";
import { SEED_COPY } from "@/lib/copy";
import { deleteAllTenantMedia, deleteMedia, extractMediaIdFromUrl, getStorageProvider, MAX_TENANT_MEDIA_BYTES, tenantMediaBytes } from "@/lib/media";
import {
  DEFAULT_PHOTO_CAPTIONS,
  DEMO_PHOTO_URLS,
  PHOTO_SLOTS,
  RESERVED_SLUGS,
  SLUG_REGEX,
  type AdminPayload,
  type AdminPhotoInfo,
  type AudioSlot,
  type DateCard,
  type PhotoSlot,
  type PublicPayload,
  type PublicPhoto,
  type TenantStatus,
  type TenantSummary,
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
  const [pageRows, photoRows] = await Promise.all([
    db.select().from(tenantPages).where(eq(tenantPages.tenantId, tenantId)).limit(1),
    db.select().from(tenantPhotos).where(eq(tenantPhotos.tenantId, tenantId)),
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
  };
}

export async function getAdminPayload(tenantId: TenantId): Promise<AdminPayload> {
  const db = getDb();
  const [tenantRows, pageRows, photoRows, bytes] = await Promise.all([
    db.select().from(tenants).where(eq(tenants.id, tenantId)).limit(1),
    db.select().from(tenantPages).where(eq(tenantPages.tenantId, tenantId)).limit(1),
    db.select().from(tenantPhotos).where(eq(tenantPhotos.tenantId, tenantId)),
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
      updatedAt: page.updatedAt,
    },
    photos,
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
