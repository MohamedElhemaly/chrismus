import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/owner";
import { countTenants, listTenants } from "@/lib/repo";
import { ClientsTable } from "./ClientsTable";

export const dynamic = "force-dynamic";

export default async function OwnerPage() {
  const owner = await requireOwner();
  if (!owner) {
    redirect("/owner/login");
  }

  const [tenants, counts] = await Promise.all([listTenants(), countTenants()]);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "";

  return (
    <ClientsTable
      initialTenants={tenants}
      initialCounts={counts}
      baseUrl={baseUrl}
    />
  );
}
