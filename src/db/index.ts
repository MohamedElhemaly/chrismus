import fs from "fs";
import os from "os";
import path from "path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";
import { hashPassword } from "@/lib/auth";
import {
  SEED_GIFT_TAGS,
  SEED_MILESTONES,
  SEED_ORNAMENTS,
  SEED_POLAROIDS,
  SEED_SETTINGS,
  SEED_STORY_SLIDES,
} from "./seed-data";

function resolveDatabaseUrl(): string {
  const envUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (envUrl) return envUrl;

  const isServerless =
    process.env.VERCEL === "1" ||
    Boolean(process.env.VERCEL_ENV) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

  if (isServerless) {
    // Vercel/Lambda root filesystem (/var/task) is read-only; /tmp is writable.
    const tmpFile = path.join(os.tmpdir(), "gift.db").replace(/\\/g, "/");
    return `file:${tmpFile}`;
  }

  try {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    return `file:${path.join(dataDir, "gift.db").replace(/\\/g, "/")}`;
  } catch {
    // Fallback for any read-only filesystem
    const tmpFile = path.join(os.tmpdir(), "gift.db").replace(/\\/g, "/");
    return `file:${tmpFile}`;
  }
}

const url = resolveDatabaseUrl();
const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;

export const client = createClient({
  url,
  authToken,
});

export const db = drizzle(client, { schema });

const globalForDb = globalThis as unknown as {
  __giftDbInitPromise?: Promise<void>;
};

async function runSchemaAndSeed(): Promise<void> {
  await client.executeMultiple(`
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY,
      public_password_hash TEXT NOT NULL,
      year_text TEXT NOT NULL DEFAULT '2027',
      hero_title TEXT NOT NULL DEFAULT 'happy new year',
      hero_subtitle TEXT NOT NULL DEFAULT 'كل الي بينا السنه دي هنا',
      hero_photo_url TEXT NOT NULL DEFAULT '/demo/couple-hero.jpg',
      audio_url TEXT NOT NULL DEFAULT '/demo/holiday-melody.wav',
      audio_title TEXT NOT NULL DEFAULT 'Holiday Music Box',
      letter_title TEXT NOT NULL DEFAULT 'my fav person',
      letter_body TEXT NOT NULL,
      tree_title TEXT NOT NULL DEFAULT 'زيني شجرتنا',
      tree_subtitle TEXT NOT NULL DEFAULT 'كل زينه فيهم جواها يوم بينا مش هنساه',
      counter_title TEXT NOT NULL DEFAULT 'بقالنا سوا',
      counter_start_date TEXT NOT NULL DEFAULT '2025-05-29T18:00:00.000Z',
      counter_subtitle TEXT NOT NULL DEFAULT 'وكل ثانية بتعدي بنرتبط اكتر اننا سوا',
      dates_title TEXT NOT NULL DEFAULT 'تواريخ مش هننساها',
      story_button_label TEXT NOT NULL DEFAULT 'story',
      footer_handle TEXT NOT NULL DEFAULT '@our.2027.story',
      story_use_gallery INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ornaments (
      id TEXT PRIMARY KEY,
      image_url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      date_label TEXT NOT NULL DEFAULT '',
      slot_index INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS polaroids (
      id TEXT PRIMARY KEY,
      image_url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      date_label TEXT NOT NULL DEFAULT '',
      tilt REAL NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      date_text TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS gift_tags (
      id TEXT PRIMARY KEY,
      note TEXT NOT NULL,
      badge TEXT NOT NULL DEFAULT 'star',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS story_slides (
      id TEXT PRIMARY KEY,
      image_url TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      date_label TEXT NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      filename TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const existing = await db.select({ id: schema.siteSettings.id }).from(schema.siteSettings).limit(1);
  if (existing.length > 0) return;

  const now = new Date().toISOString();
  const defaultPublicPassword = process.env.DEFAULT_PUBLIC_PASSWORD?.trim() || "2027";
  await db.insert(schema.siteSettings).values({
    ...SEED_SETTINGS,
    publicPasswordHash: hashPassword(defaultPublicPassword),
    updatedAt: now,
  });

  await db.insert(schema.ornaments).values(
    SEED_ORNAMENTS.map((item) => ({ ...item, createdAt: now }))
  );
  await db.insert(schema.polaroids).values(
    SEED_POLAROIDS.map((item) => ({ ...item, createdAt: now }))
  );
  await db.insert(schema.milestones).values(
    SEED_MILESTONES.map((item) => ({ ...item, createdAt: now }))
  );
  await db.insert(schema.giftTags).values(
    SEED_GIFT_TAGS.map((item) => ({ ...item, createdAt: now }))
  );
  await db.insert(schema.storySlides).values(
    SEED_STORY_SLIDES.map((item) => ({ ...item, createdAt: now }))
  );
}

export async function ensureDbReady(): Promise<void> {
  if (!globalForDb.__giftDbInitPromise) {
    globalForDb.__giftDbInitPromise = runSchemaAndSeed().catch((err) => {
      globalForDb.__giftDbInitPromise = undefined;
      throw err;
    });
  }
  return globalForDb.__giftDbInitPromise;
}
