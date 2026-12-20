import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PromoClient } from "@/components/PromoClient";

export const metadata: Metadata = {
  title: "Promo — Belanja lebih hemat",
  description: "Pilih promo kebutuhan harian dan bahan segar PASARI.",
  alternates: { canonical: "/promo" },
};

export default function PromoPage() {
  return (
    <>
      <SiteHeader />
      <PromoClient />
      <SiteFooter />
    </>
  );
}
