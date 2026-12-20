"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Percent, Sparkles, Tag } from "lucide-react";
import { ProductTile } from "@/components/ProductTile";
import { useShop } from "@/components/ShopProvider";

interface PromoDeal {
  id: string;
  tag: string;
  title: string;
  detail: string;
  category: string;
}

const PROMO_DEALS: PromoDeal[] = [
  {
    id: "hemat-sayur",
    tag: "HEMAT HARIAN",
    title: "Paket Sayur Segar",
    detail: "Harga spesial untuk produk sayuran segar pilihan bertanda promo.",
    category: "Sayur",
  },
  {
    id: "protein-segar",
    tag: "PILIHAN DAPUR",
    title: "Promo Daging & Sembako",
    detail: "Stok daging (ayam, ikan, sapi, bebek), bumbu, dan sembako pilihan.",
    category: "Semua",
  },
];

export function PromoClient() {
  const { products } = useShop();
  const [selectedCat, setSelectedCat] = useState("Semua");

  const promoProducts = useMemo(
    () => products.filter((p) => Boolean(p.oldPrice)),
    [products],
  );

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(promoProducts.map((p) => p.category)))],
    [promoProducts],
  );

  const filtered = useMemo(
    () =>
      selectedCat === "Semua"
        ? promoProducts
        : promoProducts.filter((p) => p.category === selectedCat),
    [promoProducts, selectedCat],
  );

  return (
    <main id="main-content" className="container page-wrap promo-page">
      <div className="breadcrumb">
        <Link href="/">Beranda</Link> / Promo
      </div>

      <div className="promo-page-head">
        <h1>Belanja lebih hemat</h1>
        <p>Pilih promonya, cek syaratnya.</p>
      </div>

      <Link href="/#bisnis" className="promo-club-banner">
        <span className="promo-club-icon" aria-hidden="true">
          <Sparkles size={22} />
        </span>
        <span className="promo-club-copy">
          <strong>PASARI Business: harga grosir untuk kebutuhan rutin</strong>
          <span>Lebih hemat untuk warung, restoran, dan stok dapur keluarga.</span>
        </span>
        <ArrowRight size={18} className="promo-club-arrow" />
      </Link>

      <div className="promo-deals-grid">
        {PROMO_DEALS.map((deal) => (
          <button
            key={deal.id}
            type="button"
            className={`promo-deal-card ${selectedCat === deal.category ? "is-active" : ""}`}
            onClick={() => setSelectedCat(deal.category)}
          >
            <span className="promo-deal-tag">
              <Percent size={12} />
              {deal.tag}
            </span>
            <b>{deal.title}</b>
            <small>{deal.detail}</small>
          </button>
        ))}
      </div>

      <div className="promo-filter-bar" role="tablist" aria-label="Filter kategori promo">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={selectedCat === c}
            className={selectedCat === c ? "is-active" : ""}
            onClick={() => setSelectedCat(c)}
          >
            {c === "Semua" ? "Semua promo" : c}
          </button>
        ))}
      </div>

      <div className="catalog-subhead">
        <span>
          <Tag size={13} style={{ display: "inline", verticalAlign: "-2px", marginRight: 5 }} />
          <b>{filtered.length}</b> produk promo tersedia
        </span>
        <Link href="/belanja">Lihat semua produk →</Link>
      </div>

      {filtered.length > 0 ? (
        <div className="product-grid">
          {filtered.map((p) => (
            <ProductTile key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h3>Belum ada promo di kategori ini</h3>
          <p>Pilih kategori lain atau lihat seluruh katalog PASARI.</p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setSelectedCat("Semua")}
          >
            Tampilkan semua promo
          </button>
        </div>
      )}
    </main>
  );
}
