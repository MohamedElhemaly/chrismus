import React from "react";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAdminDashboardData } from "@/lib/data";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  const initialData = authed ? await getAdminDashboardData() : null;

  return <AdminDashboard initialAuthed={authed} initialData={initialData} />;
}
