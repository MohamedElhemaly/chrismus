import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "./experience/shagratna.css";
import { ADMIN_COPY } from "@/lib/copy";
import { getGateInfo, getPublicPayload, getTenantBySlug } from "@/lib/repo";
import { resolveGate } from "@/lib/session";
import { ShagratnaExperience } from "./experience/ShagratnaExperience";

export const dynamic = "force-dynamic";

export async function generateMetadata(context: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  try {
    const { slug } = await context.params;
    const tenant = await getTenantBySlug(slug);
    if (!tenant || tenant.status !== "live") {
      return { title: "شجرتنا", robots: { index: false, follow: false } };
    }
    const gate = await getGateInfo(tenant.id);
    if (!gate) {
      return { title: "شجرتنا", robots: { index: false, follow: false } };
    }
    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "").replace(/\/$/, "");
    const ogImage = gate.gatePhotoUrl.startsWith("http")
      ? gate.gatePhotoUrl
      : baseUrl
        ? `${baseUrl}${gate.gatePhotoUrl}`
        : gate.gatePhotoUrl;

    return {
      title: `${gate.yearText} — ${gate.heroTitle}`,
      description: gate.heroSubtitle || "كل اللي بينا السنة دي هنا",
      robots: { index: false, follow: false },
      openGraph: {
        title: `${gate.yearText} — ${gate.heroTitle}`,
        description: gate.heroSubtitle || "كل اللي بينا السنة دي هنا",
        images: [{ url: ogImage }],
      },
    };
  } catch {
    return { title: "شجرتنا", robots: { index: false, follow: false } };
  }
}

export default async function TenantPublicPage(context: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await context.params;

  let tenant = null;
  try {
    tenant = await getTenantBySlug(slug);
  } catch (err) {
    console.error("[tenant-page] db error:", err);
    return (
      <main className="sg-velvet-bg min-h-screen flex items-center justify-center p-6">
        <div className="rounded-2xl bg-[#F6EBD7] px-6 py-7 text-center text-[#4A0F16]">
          <p className="font-bold text-[16px]">{ADMIN_COPY.messages.notReady}</p>
        </div>
      </main>
    );
  }

  if (!tenant || tenant.status !== "live") {
    notFound();
  }

  const unlocked = await resolveGate(tenant.slug, tenant.id);

  if (unlocked) {
    const payload = await getPublicPayload(tenant.id);
    return (
      <ShagratnaExperience
        slug={tenant.slug}
        initialUnlocked={true}
        initialGate={payload.gate}
        initialPayload={payload}
      />
    );
  }

  const gate = await getGateInfo(tenant.id);
  if (!gate) notFound();

  return (
    <ShagratnaExperience
      slug={tenant.slug}
      initialUnlocked={false}
      initialGate={gate}
      initialPayload={null}
    />
  );
}
