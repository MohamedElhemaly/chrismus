import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ADMIN_COPY } from "@/lib/copy";
import { requireOwner } from "@/lib/owner";
import { asTenantId, deleteTenant, updateTenant } from "@/lib/repo";

const patchSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  slug: z.string().trim().min(3).max(40).optional(),
  status: z.enum(["draft", "live", "paused"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const owner = await requireOwner();
    if (!owner) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "البيانات مش صحيحة" }, { status: 400 });
    }

    const tenant = await updateTenant(asTenantId(id), parsed.data);
    return NextResponse.json({ ok: true, tenant });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "TENANT_NOT_FOUND") {
      return NextResponse.json({ error: "العميل مش موجود" }, { status: 404 });
    }
    if (code === "SLUG_TAKEN") {
      return NextResponse.json({ error: "اللينك ده مستخدم بالفعل" }, { status: 409 });
    }
    if (code === "INVALID_SLUG") {
      return NextResponse.json({ error: "اللينك مش صحيح أو محجوز" }, { status: 400 });
    }
    console.error("[owner-tenant-patch] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const owner = await requireOwner();
    if (!owner) {
      return NextResponse.json({ error: ADMIN_COPY.messages.invalidCredentials }, { status: 401 });
    }
    const { id } = await context.params;
    const result = await deleteTenant(asTenantId(id));
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const code = err instanceof Error ? err.message : "";
    if (code === "TENANT_NOT_FOUND") {
      return NextResponse.json({ error: "العميل مش موجود" }, { status: 404 });
    }
    console.error("[owner-tenant-delete] error:", err);
    return NextResponse.json({ error: ADMIN_COPY.messages.saveFailed }, { status: 500 });
  }
}
