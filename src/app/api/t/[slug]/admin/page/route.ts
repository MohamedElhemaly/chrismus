import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword } from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import { updatePage, updatePhotoCaption } from "@/lib/repo";
import { resolveAdminTenant } from "@/lib/session";
import { PHOTO_SLOTS, type PhotoSlot } from "@/lib/types";

const dateCardSchema = z.object({
  title: z.string().trim().max(60),
  date: z.string().trim().max(30),
});

const patchSchema = z.object({
  gatePassword: z.string().min(4).max(64).optional(),
  gateHint: z.string().trim().max(80).optional(),
  yearText: z.string().trim().min(1).max(8).optional(),
  heroTitle: z.string().trim().min(1).max(40).optional(),
  heroSubtitle: z.string().trim().max(60).optional(),
  fromName: z.string().trim().max(40).optional(),
  toName: z.string().trim().max(40).optional(),
  togetherSince: z.string().trim().min(4).max(64).optional(),
  letterTitle: z.string().trim().max(60).optional(),
  letterBody: z.string().max(1200).optional(),
  treeTitle: z.string().trim().max(40).optional(),
  treeSubtitle: z.string().trim().max(90).optional(),
  counterTitle: z.string().trim().max(30).optional(),
  counterSubtitle: z.string().trim().max(90).optional(),
  datesTitle: z.string().trim().max(40).optional(),
  dates: z.array(dateCardSchema).max(3).optional(),
  tags: z.array(z.string().trim().max(40)).max(5).optional(),
  counterTargetAt: z.string().trim().max(64).nullable().optional(),
  counterTargetLabel: z.string().trim().max(30).optional(),
  closingTitle: z.string().trim().max(60).optional(),
  closingBody: z.string().max(600).optional(),
  messages: z.array(z.string().trim().max(140)).max(3).optional(),
  reasons: z.array(z.string().trim().max(90)).max(7).optional(),
  lyrics: z.array(z.string().trim().max(90)).max(4).optional(),
  photoCaptions: z
    .record(z.string(), z.string().trim().max(60))
    .optional(),
});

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
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (key === "gatePassword") fieldErrors[key] = ADMIN_COPY.messages.gatePasswordRange;
        else fieldErrors[key] = "القيمة دي مش مظبوطة أو أطول من المسموح";
      }
      return NextResponse.json(
        { error: "راجع الحقول اللي فيها غلط", fieldErrors },
        { status: 400 }
      );
    }

    const { gatePassword, togetherSince, counterTargetAt, letterBody, photoCaptions, ...rest } = parsed.data;
    const patch: Parameters<typeof updatePage>[1] = { ...rest };

    if (counterTargetAt !== undefined && counterTargetAt !== null && counterTargetAt !== "") {
      const target = new Date(counterTargetAt);
      if (Number.isNaN(target.getTime())) {
        return NextResponse.json(
          { error: "التاريخ مش صحيح", fieldErrors: { counterTargetAt: "التاريخ مش صحيح" } },
          { status: 400 }
        );
      }
      patch.counterTargetAt = target.toISOString();
    } else if (counterTargetAt === null || counterTargetAt === "") {
      patch.counterTargetAt = null;
    }

    if (togetherSince !== undefined) {
      const dt = new Date(togetherSince);
      if (Number.isNaN(dt.getTime())) {
        return NextResponse.json(
          { error: "التاريخ مش صحيح", fieldErrors: { togetherSince: "التاريخ مش صحيح" } },
          { status: 400 }
        );
      }
      patch.togetherSince = dt.toISOString();
    }

    if (letterBody !== undefined) {
      const paragraphs = letterBody
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean);
      if (paragraphs.length > 6) {
        return NextResponse.json(
          {
            error: "الخطاب أقصى حاجة ٦ فقرات",
            fieldErrors: { letterBody: "الخطاب أقصى حاجة ٦ فقرات" },
          },
          { status: 400 }
        );
      }
      patch.letterBody = letterBody;
    }

    if (gatePassword !== undefined) {
      patch.gatePasswordHash = hashPassword(gatePassword);
    }

    if (photoCaptions) {
      for (const [slot, caption] of Object.entries(photoCaptions)) {
        if ((PHOTO_SLOTS as readonly string[]).includes(slot)) {
          await updatePhotoCaption(session.tenantId, slot as PhotoSlot, caption);
        }
      }
    }

    const data = await updatePage(session.tenantId, patch);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    console.error("[tadmin-page] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
