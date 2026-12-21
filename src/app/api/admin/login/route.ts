import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { setAdminSessionCookie, verifyAdminCredentials } from "@/lib/auth";

const loginSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Username and password are required" }, { status: 400 });
    }

    const valid = verifyAdminCredentials(parsed.data.username, parsed.data.password);
    if (!valid) {
      return NextResponse.json({ error: "Invalid admin credentials" }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true, username: parsed.data.username.trim() });
    setAdminSessionCookie(res, parsed.data.username.trim());
    return res;
  } catch (err) {
    console.error("POST /api/admin/login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
