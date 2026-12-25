import { redirect } from "next/navigation";
import { ADMIN_COPY } from "@/lib/copy";
import { isValidSlug } from "@/lib/repo";

export const dynamic = "force-dynamic";

export default function RootPage() {
  const defaultSlug = process.env.DEFAULT_TENANT_SLUG?.trim().toLowerCase();
  if (defaultSlug && isValidSlug(defaultSlug)) {
    redirect(`/t/${defaultSlug}`);
  }

  return (
    <main className="sg-velvet-bg min-h-screen w-full flex items-center justify-center p-6">
      <div className="w-full max-w-[340px] rounded-2xl bg-[#F6EBD7] px-6 py-8 text-center text-[#170E10] shadow-[0_18px_34px_rgba(0,0,0,0.45)] border border-[#D8B26A]/50">
        <h1 className="text-[22px] font-extrabold text-[#4A0F16]">
          {ADMIN_COPY.labels.linkMissingTitle}
        </h1>
        <p className="mt-2 text-[14px] font-medium text-[#5C3D34]">
          {ADMIN_COPY.labels.linkMissingSub}
        </p>
      </div>
    </main>
  );
}
