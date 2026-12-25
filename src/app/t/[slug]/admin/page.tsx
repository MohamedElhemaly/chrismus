import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getAdminPayload } from "@/lib/repo";
import { getAdminCookieName, resolveAdminTenant } from "@/lib/session";
import { AdminLogin } from "./AdminLogin";
import { AdminShell } from "./AdminShell";

export const dynamic = "force-dynamic";

export default async function TenantAdminPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;
  const cookieStore = await cookies();
  const hasCookie = Boolean(cookieStore.get(getAdminCookieName(slug))?.value);

  const session = await resolveAdminTenant(slug);
  if (!session) {
    // If a session cookie was presented for another tenant / invalid slug, return 404 (no discovery)
    if (hasCookie) {
      notFound();
    }
    return <AdminLogin slug={slug} />;
  }

  const data = await getAdminPayload(session.tenantId);
  const publicBaseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";

  return <AdminShell slug={slug} initialData={data} publicBaseUrl={publicBaseUrl} />;
}
