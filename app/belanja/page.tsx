"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductTile } from "@/components/ProductTile";
import { SelectDropdown } from "@/components/SelectDropdown";
import { useShop } from "@/components/ShopProvider";

const SORT_OPTIONS = [
  { value: "rekomendasi", label: "Rekomendasi" },
  { value: "termurah", label: "Harga terendah" },
  { value: "termahal", label: "Harga tertinggi" },
  { value: "nama", label: "Nama A–Z" },
];

const PRICE_OPTIONS = [
  { value: "semua", label: "Semua harga" },
  { value: "20", label: "Hingga Rp20.000" },
  { value: "40", label: "Hingga Rp40.000" },
];

function BelanjaContent({ initialPromo }: { initialPromo: boolean }) {
  const { products, categories } = useShop();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Semua");
  const [sort, setSort] = useState("rekomendasi");
  const [maxPrice, setMaxPrice] = useState("semua");
  const [promo, setPromo] = useState(initialPromo);

  const list = useMemo(() => {
    const normalized = q.trim().toLocaleLowerCase("id-ID");
    return products
      .filter(
        (p) =>
          (cat === "Semua" || p.category === cat) &&
          (!normalized ||
            `${p.name} ${p.category} ${p.description}`
              .toLocaleLowerCase("id-ID")
              .includes(normalized)) &&
          (maxPrice === "semua" ||
            (maxPrice === "20" && p.price <= 20000) ||
            (maxPrice === "40" && p.price <= 40000)) &&
          (!promo || !!p.oldPrice),
      )
      .sort((a, b) =>
        sort === "termurah"
          ? a.price - b.price
          : sort === "termahal"
            ? b.price - a.price
            : sort === "nama"
              ? a.name.localeCompare(b.name)
              : 0,
      );
  }, [products, q, cat, sort, maxPrice, promo]);

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="container page-wrap">
        <div className="breadcrumb">
          <Link href="/">Beranda</Link> / Belanja
        </div>
        <div className="page-heading">
          <div>
            <span className="eyebrow">PASARI GROCERY</span>
            <h1>
              Temukan kebutuhan <em>harianmu.</em>
            </h1>
            <p>Pilih bahan segar dan kebutuhan dapur dalam satu tempat.</p>
          </div>
          <div className="delivery-pill">✳ Data produk demo</div>
        </div>

        <div className="catalog-tools">
          <label className="search-field">
            <Search />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari sayur, buah, protein, dan lainnya..."
              aria-label="Cari produk"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Hapus pencarian">
                <X size={16} />
              </button>
            )}
          </label>
          <SelectDropdown
            value={sort}
            onChange={setSort}
            options={SORT_OPTIONS}
            ariaLabel="Urutkan produk"
            icon={<SlidersHorizontal size={16} />}
            className="sort-dropdown"
          />
        </div>

        <div className="catalog-layout">
          <aside className="catalog-sidebar">
            <b>Kategori</b>
            <div className="catalog-cat-row">
              <button className={cat === "Semua" ? "active" : ""} onClick={() => setCat("Semua")}>
                Semua produk
              </button>
              {categories.map((c) => (
                <button
                  key={c.slug}
                  className={cat === c.name ? "active" : ""}
                  onClick={() => setCat(c.name)}
                >
                  {c.icon} {c.name}
                </button>
              ))}
            </div>
            <hr />
            <b>Rentang harga</b>
            <div className="catalog-filter-row">
              <SelectDropdown
                value={maxPrice}
                onChange={setMaxPrice}
                options={PRICE_OPTIONS}
                ariaLabel="Filter rentang harga"
                className="price-dropdown"
              />
              <label className="filter-check">
                <input
                  type="checkbox"
                  checked={promo}
                  onChange={(e) => setPromo(e.target.checked)}
                />{" "}
                Sedang promo
              </label>
            </div>
          </aside>

          <section className="catalog-main">
            <div className="catalog-subhead">
              <span>
                <b>{list.length}</b> produk ditemukan
              </span>
              <span>Harga dalam Rupiah</span>
            </div>
            <div className="active-filters">
              {cat !== "Semua" && (
                <button type="button" onClick={() => setCat("Semua")}>
                  {cat} <X size={12} />
                </button>
              )}
              {maxPrice !== "semua" && (
                <button type="button" onClick={() => setMaxPrice("semua")}>
                  Filter harga <X size={12} />
                </button>
              )}
              {promo && (
                <button type="button" onClick={() => setPromo(false)}>
                  Promo <X size={12} />
                </button>
              )}
            </div>
            {list.length ? (
              <div className="product-grid">
                {list.map((p) => (
                  <ProductTile key={p.id} product={p} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Search size={34} />
                <h3>Produk belum ditemukan</h3>
                <p>Coba kata kunci, kategori, atau filter yang berbeda.</p>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setQ("");
                    setCat("Semua");
                    setMaxPrice("semua");
                    setPromo(false);
                  }}
                >
                  Reset filter
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="business-mini">
          <div>
            <b>Belanja untuk usaha?</b>
            <span>Hubungi tim PASARI Business untuk kebutuhan rutin dan volume besar.</span>
          </div>
          <Link href="/#bisnis">
            Pelajari layanan <ArrowRight size={15} />
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

function BelanjaPageInner() {
  const searchParams = useSearchParams();
  const promoParam = searchParams.get("promo") === "1";
  return <BelanjaContent key={promoParam ? "promo" : "all"} initialPromo={promoParam} />;
}

export default function Belanja() {
  return (
    <Suspense fallback={<main className="container page-wrap" />}>
      <BelanjaPageInner />
    </Suspense>
  );
}
