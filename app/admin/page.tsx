import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/db/auth";
import { allowsDemoMode, isDbConfigured } from "@/lib/db/config";
import { loadAdminData } from "@/lib/admin-data";
import { AdminApp } from "./AdminApp";
import { demoData } from "./demo-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isDbConfigured()) {
    if (!allowsDemoMode()) {
      return <main className="container page-wrap"><div className="empty-state"><h1>Admin belum tersedia</h1><p>Database belum dikonfigurasi. Hubungi administrator sistem.</p></div></main>;
    }
    return <AdminApp demo session={null} data={demoData} />;
  }
  // Authentication AND authorization are decided here, on the server, from Postgres.
  const session = await getStaffSession();
  if (!session) redirect("/masuk?next=/admin");
  const data = await loadAdminData();
  return <AdminApp demo={false} session={session} data={data} />;
}
