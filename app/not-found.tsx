import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="container page-wrap">
        <section className="empty-state">
          <span className="eyebrow">404 · HALAMAN TIDAK DITEMUKAN</span>
          <h1>Sepertinya halaman ini tidak tersedia.</h1>
          <p>Periksa kembali alamat halaman atau lanjutkan belanja dari katalog PASARI.</p>
          <Link href="/belanja" className="btn btn-primary">Jelajahi produk</Link>
        </section>
      </main>
    </>
  );
}
