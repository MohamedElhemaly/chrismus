import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGiftContent, getRawSettingsRow } from "@/lib/data";
import {
  clearPublicUnlockCookie,
  getPasswordVersion,
  setPublicUnlockCookie,
  verifyPassword,
} from "@/lib/auth";

const unlockSchema = z.object({
  password: z.string().min(1, "Password is required").max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = unlockSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter the password" }, { status: 400 });
    }

    const rawSettings = await getRawSettingsRow();
    const ok = verifyPassword(parsed.data.password, rawSettings.publicPasswordHash);
    if (!ok) {
      return NextResponse.json({ error: "Wrong password" }, { status: 401 });
    }

    const content = await getGiftContent();
    const res = NextResponse.json({
      unlocked: true,
      content,
    });
    setPublicUnlockCookie(res, getPasswordVersion(rawSettings.publicPasswordHash));
    return res;
  } catch (err) {
    console.error("POST /api/unlock error:", err);
    return NextResponse.json({ error: "Unable to verify password" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ unlocked: false });
  clearPublicUnlockCookie(res);
  return res;
}
