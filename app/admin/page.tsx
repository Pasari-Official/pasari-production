import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/insforge/server";
import { allowsDemoMode, isInsforgeConfigured } from "@/lib/insforge/config";
import { loadAdminData } from "@/lib/admin-data";
import { AdminApp } from "./AdminApp";
import { demoData } from "./demo-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isInsforgeConfigured()) {
    if (!allowsDemoMode()) {
      return <main className="container page-wrap"><div className="empty-state"><h1>Admin belum tersedia</h1><p>Backend belum dikonfigurasi. Hubungi administrator sistem.</p></div></main>;
    }
    return <AdminApp demo session={null} data={demoData} />;
  }
  // Authentication AND authorization are decided here, on the server, from the database.
  const session = await getStaffSession();
  if (!session) redirect("/masuk?next=/admin");
  const data = await loadAdminData();
  return <AdminApp demo={false} session={session} data={data} />;
}
