import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, ensureDbReady } from "@/db";
import { giftTags, milestones, ornaments, polaroids, storySlides } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
import { isValidAssetUrl } from "@/lib/format";

const urlSchema = z.string().trim().refine(isValidAssetUrl, { message: "Invalid image URL" });

const createSchemas = {
  ornaments: z.object({
    imageUrl: urlSchema,
    caption: z.string().trim().max(500).default(""),
    dateLabel: z.string().trim().max(80).default(""),
    slotIndex: z.number().int().min(0).max(19).optional(),
  }),
  polaroids: z.object({
    imageUrl: urlSchema,
    caption: z.string().trim().max(500).default(""),
    dateLabel: z.string().trim().max(80).default(""),
    tilt: z.number().min(-10).max(10).optional(),
  }),
  milestones: z.object({
    title: z.string().trim().min(1).max(160),
    dateText: z.string().trim().min(1).max(120),
  }),
  giftTags: z.object({
    note: z.string().trim().min(1).max(240),
    badge: z.enum(["star", "holly", "none"]).default("star"),
  }),
  storySlides: z.object({
    imageUrl: urlSchema,
    caption: z.string().trim().max(500).default(""),
    dateLabel: z.string().trim().max(80).default(""),
  }),
};

const tableMap = {
  ornaments,
  polaroids,
  milestones,
  giftTags,
  storySlides,
};

type CollectionKey = keyof typeof tableMap;

function isCollectionKey(value: string): value is CollectionKey {
  return value in tableMap;
}

const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ collection: string }> }
) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collection } = await context.params;
    if (!isCollectionKey(collection)) {
      return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
    }

    await ensureDbReady();
    const body = await req.json();
    const now = new Date().toISOString();
    const id = crypto.randomUUID();

    if (collection === "ornaments") {
      const parsed = createSchemas.ornaments.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid ornament data" }, { status: 400 });
      }
      const existing = await db.select({ sortOrder: ornaments.sortOrder }).from(ornaments);
      const nextSort = existing.length ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
      const item = {
        id,
        imageUrl: parsed.data.imageUrl,
        caption: parsed.data.caption,
        dateLabel: parsed.data.dateLabel,
        slotIndex: parsed.data.slotIndex ?? nextSort % 10,
        sortOrder: nextSort,
        createdAt: now,
      };
      await db.insert(ornaments).values(item);
      return NextResponse.json({ ok: true, item }, { status: 201 });
    }

    if (collection === "polaroids") {
      const parsed = createSchemas.polaroids.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid polaroid data" }, { status: 400 });
      }
      const existing = await db.select({ sortOrder: polaroids.sortOrder }).from(polaroids);
      const nextSort = existing.length ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
      const defaultTilts = [-2.4, 2.2, -1.8, 2.6, -2.1, 1.9];
      const item = {
        id,
        imageUrl: parsed.data.imageUrl,
        caption: parsed.data.caption,
        dateLabel: parsed.data.dateLabel,
        tilt: parsed.data.tilt ?? defaultTilts[nextSort % defaultTilts.length],
        sortOrder: nextSort,
        createdAt: now,
      };
      await db.insert(polaroids).values(item);
      return NextResponse.json({ ok: true, item }, { status: 201 });
    }

    if (collection === "milestones") {
      const parsed = createSchemas.milestones.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid milestone data" }, { status: 400 });
      }
      const existing = await db.select({ sortOrder: milestones.sortOrder }).from(milestones);
      const nextSort = existing.length ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
      const item = {
        id,
        title: parsed.data.title,
        dateText: parsed.data.dateText,
        sortOrder: nextSort,
        createdAt: now,
      };
      await db.insert(milestones).values(item);
      return NextResponse.json({ ok: true, item }, { status: 201 });
    }

    if (collection === "giftTags") {
      const parsed = createSchemas.giftTags.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid gift tag data" }, { status: 400 });
      }
      const existing = await db.select({ sortOrder: giftTags.sortOrder }).from(giftTags);
      const nextSort = existing.length ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
      const item = {
        id,
        note: parsed.data.note,
        badge: parsed.data.badge,
        sortOrder: nextSort,
        createdAt: now,
      };
      await db.insert(giftTags).values(item);
      return NextResponse.json({ ok: true, item }, { status: 201 });
    }

    // storySlides
    const parsed = createSchemas.storySlides.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid story slide data" }, { status: 400 });
    }
    const existing = await db.select({ sortOrder: storySlides.sortOrder }).from(storySlides);
    const nextSort = existing.length ? Math.max(...existing.map((r) => r.sortOrder)) + 1 : 0;
    const item = {
      id,
      imageUrl: parsed.data.imageUrl,
      caption: parsed.data.caption,
      dateLabel: parsed.data.dateLabel,
      sortOrder: nextSort,
      createdAt: now,
    };
    await db.insert(storySlides).values(item);
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/items/[collection] error:", err);
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ collection: string }> }
) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collection } = await context.params;
    if (!isCollectionKey(collection)) {
      return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reorder payload" }, { status: 400 });
    }

    await ensureDbReady();
    const table = tableMap[collection];
    await Promise.all(
      parsed.data.ids.map((itemId, index) =>
        db.update(table).set({ sortOrder: index }).where(eq(table.id, itemId))
      )
    );

    const items = await db
      .select()
      .from(table)
      .orderBy(asc(table.sortOrder), asc(table.createdAt));

    return NextResponse.json({ ok: true, items });
  } catch (err) {
    console.error("PATCH /api/admin/items/[collection] error:", err);
    return NextResponse.json({ error: "Failed to reorder items" }, { status: 500 });
  }
}
