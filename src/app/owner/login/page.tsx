import { redirect } from "next/navigation";
import { getOwnerConfig, requireOwner } from "@/lib/owner";
import { getSessionSecret } from "@/lib/auth";
import { ADMIN_COPY } from "@/lib/copy";
import { OwnerLoginClient } from "./OwnerLoginClient";

export const dynamic = "force-dynamic";

export default async function OwnerLoginPage() {
  if (!getSessionSecret() || !getOwnerConfig()) {
    return (
      <main dir="rtl" className="sg-velvet-bg min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-[360px] rounded-2xl bg-[#F6EBD7] p-6 text-center text-[#4A0F16]">
          <p className="text-[16px] font-extrabold">{ADMIN_COPY.messages.notReady}</p>
        </div>
      </main>
    );
  }
  const owner = await requireOwner();
  if (owner) redirect("/owner");
  return <OwnerLoginClient />;
}
