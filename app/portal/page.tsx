import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/insforge/server";
import { PortalAuthClient } from "./PortalAuthClient";

function safeCustomerNext(v: string | undefined): string {
  if (!v) return "/akun";
  const trimmed = v.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/akun";
  }
  return /^\/[A-Za-z0-9\-_/?=&%]*$/.test(trimmed) ? trimmed : "/akun";
}

export const metadata: Metadata = {
  title: "Masuk atau Daftar Akun",
  description: "Portal akun pelanggan PASARI untuk belanja, pembayaran, dan pelacakan pesanan.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PortalPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; mode?: string; reason?: string }>;
}) {
  const { next, mode, reason } = await searchParams;
  const nextPath = safeCustomerNext(next);
  const session = await getCustomerSession();
  if (session) redirect(nextPath);

  const initialMode = mode === "register" ? "register" : mode === "forgot" ? "forgot" : "login";
  return <PortalAuthClient nextPath={nextPath} initialMode={initialMode} reason={reason} />;
}
