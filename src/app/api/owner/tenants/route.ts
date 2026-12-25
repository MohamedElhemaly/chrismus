import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COPY } from "@/lib/copy";
import { requireOwner } from "@/lib/owner";
import { countTenants, createTenant, listTenants } from "@/lib/repo";

const createSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(3).max(40),
  username: z.string().trim().min(3).max(40),
  password: z.string().min(10).max(200).optional(),
  gatePassword: z.string().min(4).max(64).optional(),
  withReadyContent: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const owner = await requireOwner();
    if (!owner) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }
    const q = req.nextUrl.searchParams.get("q") || undefined;
    const [tenants, counts] = await Promise.all([listTenants(q), countTenants()]);
    return NextResponse.json(
      { tenants, counts },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[owner-tenants-get] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const owner = await requireOwner();
    if (!owner) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "راجع بيانات العميل وحاول تاني" },
        { status: 400 }
      );
    }

    const result = await createTenant({
      displayName: parsed.data.displayName,
      slug: parsed.data.slug,
      username: parsed.data.username,
      password: parsed.data.password,
      gatePassword: parsed.data.gatePassword,
      withReadyContent: parsed.data.withReadyContent ?? true,
      status: "live",
    });

    const baseUrl = (
      process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
      req.nextUrl.origin
    ).replace(/\/$/, "");

    return NextResponse.json(
      {
        ok: true,
        tenant: result.tenant,
        username: result.admin.username,
        password: result.password, // returned ONCE, never stored or retrievable later
        publicUrl: `${baseUrl}/t/${result.tenant.slug}`,
        adminUrl: `${baseUrl}/t/${result.tenant.slug}/admin`,
      },
      { status: 201 }
    );
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "SLUG_TAKEN") {
      return NextResponse.json({ error: "اللينك ده مستخدم بالفعل" }, { status: 409 });
    }
    if (code === "INVALID_SLUG") {
      return NextResponse.json(
        { error: "اللينك لازم حروف إنجليزي صغيرة وأرقام وشرطة بس (٣ لـ ٤٠ حرف)" },
        { status: 400 }
      );
    }
    if (code === "INVALID_USERNAME") {
      return NextResponse.json(
        { error: "اسم الدخول لازم حروف إنجليزي صغيرة وأرقام (٣ لـ ٤٠ حرف)" },
        { status: 400 }
      );
    }
    if (code === "INVALID_GATE_PASSWORD") {
      return NextResponse.json(
        { error: ADMIN_COPY.messages.gatePasswordRange },
        { status: 400 }
      );
    }
    console.error("[owner-tenants-post] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
