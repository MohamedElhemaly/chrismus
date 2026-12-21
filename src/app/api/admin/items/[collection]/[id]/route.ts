import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, ensureDbReady } from "@/db";
import { giftTags, milestones, ornaments, polaroids, storySlides } from "@/db/schema";
import { isAdminAuthenticated } from "@/lib/auth";
import { isValidAssetUrl } from "@/lib/format";

const urlSchema = z.string().trim().refine(isValidAssetUrl, { message: "Invalid image URL" });

const patchSchemas = {
  ornaments: z.object({
    imageUrl: urlSchema.optional(),
    caption: z.string().trim().max(500).optional(),
    dateLabel: z.string().trim().max(80).optional(),
    slotIndex: z.number().int().min(0).max(19).optional(),
  }),
  polaroids: z.object({
    imageUrl: urlSchema.optional(),
    caption: z.string().trim().max(500).optional(),
    dateLabel: z.string().trim().max(80).optional(),
    tilt: z.number().min(-10).max(10).optional(),
  }),
  milestones: z.object({
    title: z.string().trim().min(1).max(160).optional(),
    dateText: z.string().trim().min(1).max(120).optional(),
  }),
  giftTags: z.object({
    note: z.string().trim().min(1).max(240).optional(),
    badge: z.enum(["star", "holly", "none"]).optional(),
  }),
  storySlides: z.object({
    imageUrl: urlSchema.optional(),
    caption: z.string().trim().max(500).optional(),
    dateLabel: z.string().trim().max(80).optional(),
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ collection: string; id: string }> }
) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collection, id } = await context.params;
    if (!isCollectionKey(collection)) {
      return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = patchSchemas[collection].safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload" }, { status: 400 });
    }

    await ensureDbReady();
    if (collection === "ornaments") {
      await db.update(ornaments).set(parsed.data as Partial<typeof ornaments.$inferInsert>).where(eq(ornaments.id, id));
    } else if (collection === "polaroids") {
      await db.update(polaroids).set(parsed.data as Partial<typeof polaroids.$inferInsert>).where(eq(polaroids.id, id));
    } else if (collection === "milestones") {
      await db.update(milestones).set(parsed.data as Partial<typeof milestones.$inferInsert>).where(eq(milestones.id, id));
    } else if (collection === "giftTags") {
      await db.update(giftTags).set(parsed.data as Partial<typeof giftTags.$inferInsert>).where(eq(giftTags.id, id));
    } else {
      await db.update(storySlides).set(parsed.data as Partial<typeof storySlides.$inferInsert>).where(eq(storySlides.id, id));
    }

    const table = tableMap[collection];
    const rows = await db.select().from(table).where(eq(table.id, id)).limit(1);
    if (!rows[0]) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, item: rows[0] });
  } catch (err) {
    console.error("PATCH /api/admin/items/[collection]/[id] error:", err);
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ collection: string; id: string }> }
) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { collection, id } = await context.params;
    if (!isCollectionKey(collection)) {
      return NextResponse.json({ error: "Unknown collection" }, { status: 404 });
    }

    await ensureDbReady();
    const table = tableMap[collection];
    await db.delete(table).where(eq(table.id, id));
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    console.error("DELETE /api/admin/items/[collection]/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 });
  }
}
