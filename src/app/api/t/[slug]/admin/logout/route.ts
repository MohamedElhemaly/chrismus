import { NextRequest, NextResponse } from "next/server";
import { clearAdminCookie } from "@/lib/session";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const res = NextResponse.json({ ok: true });
  clearAdminCookie(res, slug);
  return res;
}
