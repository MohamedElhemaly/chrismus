import { NextResponse } from "next/server";
import { getGiftContent, getRawSettingsRow } from "@/lib/data";
import { isPublicUnlocked } from "@/lib/auth";
import type { PublicGiftPayload } from "@/lib/types";

export async function GET() {
  try {
    const rawSettings = await getRawSettingsRow();
    const unlocked = await isPublicUnlocked(rawSettings.publicPasswordHash);

    const payload: PublicGiftPayload = {
      unlocked,
      gate: {
        yearText: rawSettings.yearText,
        heroTitle: rawSettings.heroTitle,
        heroSubtitle: rawSettings.heroSubtitle,
        heroPhotoUrl: rawSettings.heroPhotoUrl,
        audioUrl: rawSettings.audioUrl,
        audioTitle: rawSettings.audioTitle,
      },
      content: unlocked ? await getGiftContent() : null,
    };

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("GET /api/gift error:", err);
    return NextResponse.json({ error: "Failed to load gift data" }, { status: 500 });
  }
}
