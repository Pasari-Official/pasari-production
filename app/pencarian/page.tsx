"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductTile } from "@/components/ProductTile";
import { useShop } from "@/components/ShopProvider";

function SearchResults({ initialQ }: { initialQ: string }) {
  const { products } = useShop();
  const [q, setQ] = useState(initialQ);

  const normalized = q.trim().toLocaleLowerCase("id-ID");
  const list = products.filter((p) =>
    `${p.name} ${p.category} ${p.description}`.toLocaleLowerCase("id-ID").includes(normalized),
  );

  return (
    <main id="main-content" className="container page-wrap">
      <div className="breadcrumb">
        <Link href="/">Beranda</Link> / Pencarian
      </div>
      <div className="search-page-head">
        <span className="eyebrow">TEMUKAN KEBUTUHANMU</span>
        <h1>
          Mau cari <em>apa hari ini?</em>
        </h1>
        <label className="search-field">
          <Search />
          <input
            type="search"
            aria-label="Cari produk PASARI"
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Contoh: telur, bayam, beras..."
          />
        </label>
        <p>{q ? `${list.length} hasil untuk “${q}”` : "Mulai ketik nama produk atau kategori."}</p>
      </div>
      {q && (
        <div className="product-grid">
          {list.map((p) => (
            <ProductTile key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}

function SearchPageInner() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";
  return <SearchResults key={initialQ} initialQ={initialQ} />;
}

export default function SearchPage() {
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<main className="container page-wrap" />}>
        <SearchPageInner />
      </Suspense>
      <SiteFooter />
    </>
  );
}
