import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, ensureDbReady } from "@/db";
import { siteSettings } from "@/db/schema";
import { hashPassword, isAdminAuthenticated } from "@/lib/auth";
import { getAdminDashboardData } from "@/lib/data";
import { isValidAssetUrl } from "@/lib/format";

const urlField = z
  .string()
  .trim()
  .refine((v) => v === "" || isValidAssetUrl(v), { message: "Invalid URL" });

const settingsPatchSchema = z.object({
  yearText: z.string().trim().min(1).max(20).optional(),
  heroTitle: z.string().trim().min(1).max(120).optional(),
  heroSubtitle: z.string().trim().max(240).optional(),
  heroPhotoUrl: urlField.optional(),
  audioUrl: urlField.optional(),
  audioTitle: z.string().trim().max(120).optional(),
  letterTitle: z.string().trim().min(1).max(120).optional(),
  letterBody: z.string().max(10000).optional(),
  treeTitle: z.string().trim().min(1).max(120).optional(),
  treeSubtitle: z.string().trim().max(240).optional(),
  counterTitle: z.string().trim().min(1).max(120).optional(),
  counterStartDate: z.string().trim().min(4).max(80).optional(),
  counterSubtitle: z.string().trim().max(240).optional(),
  datesTitle: z.string().trim().min(1).max(120).optional(),
  storyButtonLabel: z.string().trim().min(1).max(40).optional(),
  footerHandle: z.string().trim().max(80).optional(),
  storyUseGallery: z.boolean().optional(),
  newPublicPassword: z.string().min(1).max(128).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const authed = await isAdminAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = settingsPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await ensureDbReady();
    const { newPublicPassword, counterStartDate, ...rest } = parsed.data;
    const updateValues: Partial<typeof siteSettings.$inferInsert> = {
      ...rest,
      updatedAt: new Date().toISOString(),
    };

    if (counterStartDate !== undefined) {
      const parsedDate = new Date(counterStartDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Invalid counter start date" }, { status: 400 });
      }
      updateValues.counterStartDate = parsedDate.toISOString();
    }

    if (newPublicPassword) {
      updateValues.publicPasswordHash = hashPassword(newPublicPassword);
    }

    await db.update(siteSettings).set(updateValues).where(eq(siteSettings.id, 1));
    const data = await getAdminDashboardData();
    return NextResponse.json({ ok: true, settings: data.settings });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
