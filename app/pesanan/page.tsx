import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { TrackForm } from "./TrackForm";

export const metadata: Metadata = { title: "Lacak pesanan", description: "Lacak status pesanan PASARI dengan nomor pesanan dan nomor WhatsApp.", robots: { index: false, follow: true } };

export default function Orders() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="container page-wrap">
        <div className="breadcrumb"><Link href="/">Beranda</Link> / Pesanan</div>
        <div className="page-heading"><div><span className="eyebrow">LACAK PESANAN</span><h1>Cek status pesanan Anda.</h1><p>Masukkan nomor pesanan dan nomor WhatsApp yang dipakai saat checkout. Tidak perlu akun.</p></div></div>
        <TrackForm />
      </main>
    </>
  );
}
