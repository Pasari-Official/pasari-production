import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/insforge/server";
import { allowsDemoMode, isInsforgeConfigured } from "@/lib/insforge/config";
import { SignInForm } from "./SignInForm";

export default async function MasukPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (!isInsforgeConfigured()) {
    return <main className="container page-wrap"><div className="empty-state"><h1>Backend belum dikonfigurasi</h1><p>{allowsDemoMode() ? "Mode demo aktif: buka /admin langsung." : "Hubungi administrator sistem."}</p></div></main>;
  }
  if (await getStaffSession()) redirect("/admin");
  return <SignInForm next={typeof next === "string" ? next : "/admin"} />;
}
