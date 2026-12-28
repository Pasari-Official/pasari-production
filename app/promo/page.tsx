import type { Metadata } from "next";
import Link from "next/link";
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
      <section className="home-promo-trio container" style={{ marginTop: 18 }} aria-label="Promo pilihan">
        <div className="promo-trio-grid">
          <div className="promo-trio-card promo-trio-green">
            <div className="promo-trio-copy">
              <span className="promo-trio-tag">Promo Hari Ini</span>
              <h3>Hemat hingga 40%</h3>
              <p>Untuk produk pilihan</p>
              <Link href="/belanja" className="promo-trio-btn promo-btn-green">
                Belanja Sekarang
              </Link>
            </div>
            <span className="promo-trio-art" aria-hidden="true">🥦</span>
          </div>

          <div className="promo-trio-card promo-trio-amber">
            <div className="promo-trio-copy">
              <span className="promo-trio-tag">Jumat Segar</span>
              <h3>Diskon 20% Buah</h3>
              <p>Setiap hari Jumat</p>
              <Link href="/belanja?kategori=buah" className="promo-trio-btn promo-btn-amber">
                Belanja Sekarang
              </Link>
            </div>
            <span className="promo-trio-art" aria-hidden="true">🍍</span>
          </div>

          <div className="promo-trio-card promo-trio-rose">
            <div className="promo-trio-copy">
              <span className="promo-trio-tag">Spesial Akhir Pekan</span>
              <h3>Beli 1 Gratis 1</h3>
              <p>Untuk kebutuhan dapur</p>
              <Link href="/belanja" className="promo-trio-btn promo-btn-rose">
                Belanja Sekarang
              </Link>
            </div>
            <span className="promo-trio-art" aria-hidden="true">🛒</span>
          </div>
        </div>
      </section>
      <PromoClient />
      <SiteFooter />
    </>
  );
}
