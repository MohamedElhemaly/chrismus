import { asc, eq } from "drizzle-orm";
import { db, ensureDbReady } from "@/db";
import {
  giftTags,
  milestones,
  ornaments,
  polaroids,
  siteSettings,
  storySlides,
} from "@/db/schema";
import { detectStorageProvider } from "@/lib/storage";
import type {
  AdminDashboardData,
  GiftTagItem,
  MilestoneItem,
  OrnamentItem,
  PolaroidItem,
  PublicSettings,
  StorySlideItem,
  TagBadge,
} from "@/lib/types";

function toPublicSettings(row: typeof siteSettings.$inferSelect): PublicSettings {
  return {
    yearText: row.yearText,
    heroTitle: row.heroTitle,
    heroSubtitle: row.heroSubtitle,
    heroPhotoUrl: row.heroPhotoUrl,
    audioUrl: row.audioUrl,
    audioTitle: row.audioTitle,
    letterTitle: row.letterTitle,
    letterBody: row.letterBody,
    treeTitle: row.treeTitle,
    treeSubtitle: row.treeSubtitle,
    counterTitle: row.counterTitle,
    counterStartDate: row.counterStartDate,
    counterSubtitle: row.counterSubtitle,
    datesTitle: row.datesTitle,
    storyButtonLabel: row.storyButtonLabel,
    footerHandle: row.footerHandle,
    storyUseGallery: Boolean(row.storyUseGallery),
    updatedAt: row.updatedAt,
  };
}

export async function getRawSettingsRow() {
  await ensureDbReady();
  const rows = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1);
  if (!rows[0]) {
    throw new Error("Site settings row is missing");
  }
  return rows[0];
}

export async function getGiftContent(): Promise<{
  settings: PublicSettings;
  ornaments: OrnamentItem[];
  polaroids: PolaroidItem[];
  milestones: MilestoneItem[];
  giftTags: GiftTagItem[];
  storySlides: StorySlideItem[];
}> {
  await ensureDbReady();
  const [settingsRow, ornamentRows, polaroidRows, milestoneRows, tagRows, slideRows] =
    await Promise.all([
      getRawSettingsRow(),
      db.select().from(ornaments).orderBy(asc(ornaments.sortOrder), asc(ornaments.createdAt)),
      db.select().from(polaroids).orderBy(asc(polaroids.sortOrder), asc(polaroids.createdAt)),
      db.select().from(milestones).orderBy(asc(milestones.sortOrder), asc(milestones.createdAt)),
      db.select().from(giftTags).orderBy(asc(giftTags.sortOrder), asc(giftTags.createdAt)),
      db.select().from(storySlides).orderBy(asc(storySlides.sortOrder), asc(storySlides.createdAt)),
    ]);

  return {
    settings: toPublicSettings(settingsRow),
    ornaments: ornamentRows,
    polaroids: polaroidRows,
    milestones: milestoneRows,
    giftTags: tagRows.map((tag) => ({
      ...tag,
      badge: (["star", "holly", "none"].includes(tag.badge) ? tag.badge : "none") as TagBadge,
    })),
    storySlides: slideRows,
  };
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const content = await getGiftContent();
  return {
    ...content,
    storageProvider: detectStorageProvider(),
  };
}
