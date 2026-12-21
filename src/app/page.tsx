import React from "react";
import { GiftExperience } from "@/components/festive/GiftExperience";
import { getGiftContent, getRawSettingsRow } from "@/lib/data";
import { isPublicUnlocked } from "@/lib/auth";
import type { PublicGiftPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rawSettings = await getRawSettingsRow();
  const unlocked = await isPublicUnlocked(rawSettings.publicPasswordHash);

  const initialData: PublicGiftPayload = {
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

  return <GiftExperience initialData={initialData} />;
}
