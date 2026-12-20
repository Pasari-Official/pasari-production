"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import {
  Award,
  Check,
  ChevronDown,
  ChevronRight,
  House,
  Info,
  Leaf,
  MessageCircle,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { useShop } from "@/components/ShopProvider";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductTile } from "@/components/ProductTile";
import { ProductReviews } from "@/components/ProductReviews";
import { formatRupiah } from "@/lib/data";
import { isSoldOut, maxQty, stockNote, stockStatus } from "@/lib/stock";

export default function ProductClientPage({ slug }: { slug: string }) {
  const { add, products, categories } = useShop();
  const p = products.find((x) => x.slug === slug);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  if (!p) {
    return (
      <>
        <SiteHeader />
        <main id="main-content" className="container page-wrap">
          <div className="empty-state">
            <h1>Produk tidak ditemukan</h1>
            <p>Produk yang kamu cari mungkin sudah tidak tersedia.</p>
            <Link href="/belanja" className="btn btn-primary">
              Kembali belanja
            </Link>
          </div>
        </main>
        <SiteFooter />
      </>
    );
  }

  const cat = categories.find((c) => c.name === p.category);
  const soldOut = isSoldOut(p);
  const limit = maxQty(p);
  const lowStock = stockNote(p);
  const relatedProducts = products.filter((x) => x.id !== p.id).slice(0, 4);
  const discountPct =
    p.oldPrice && p.oldPrice > p.price
      ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
      : 0;

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="pdp-page">
        <div className="container pdp-container">
          <nav aria-label="Lokasi halaman" className="pdp-breadcrumb">
            <Link href="/" aria-label="Beranda" className="pdp-crumb-home">
              <House size={15} />
            </Link>
            <ChevronRight size={14} />
            <Link href="/belanja">Semua produk</Link>
            <ChevronRight size={14} />
            <Link href={cat ? `/kategori/${cat.slug}` : "/belanja"}>{p.category}</Link>
            <ChevronRight size={14} className="pdp-crumb-last-sep" />
            <span className="pdp-crumb-current">{p.name}</span>
          </nav>

          <div className="pdp-grid">
            <div className="pdp-visual-col">
              <div className="pdp-visual-card">
                <div className={`pdp-image-stage ${p.tone}`}>
                  {(p.badge || discountPct > 0) && (
                    <span className={`product-badge ${discountPct > 0 ? "is-promo" : ""}`}>
                      {discountPct > 0 ? `Hemat ${discountPct}%` : p.badge}
                    </span>
                  )}
                  <Image
                    src={p.image}
                    alt={p.name}
                    width={1000}
                    height={1000}
                    priority
                    quality={82}
                    sizes="(max-width: 768px) 100vw, 48vw"
                  />
                  <small className="pdp-photo-caption">Foto ilustrasi produk</small>
                </div>
                <div className="product-program-strip pdp-program-strip">
                  <span className="product-program-label">
                    <Leaf size={14} />
                    <span>{p.category} · Produk Pilihan PASARI</span>
                  </span>
                  <span className="product-program-tag">Segar</span>
                </div>
              </div>
            </div>

            <div className="pdp-info-col">
              <h1 className="pdp-title">{p.name}</h1>
              <p className="pdp-subtitle">
                <Link href="/belanja">PASARI</Link> · {p.unit}
              </p>

              <div className="pdp-price-wrap">
                <div className="pdp-price-row">
                  <strong className="pdp-price">{formatRupiah(p.price)}</strong>
                  <span className="pdp-price-unit">/ {p.unit}</span>
                  <span className="pdp-price-sold">{p.sold}+ terjual</span>
                </div>
                {p.oldPrice && (
                  <div className="pdp-price-compare">
                    <del>{formatRupiah(p.oldPrice)}</del>
                    {discountPct > 0 && <span>Hemat {discountPct}%</span>}
                  </div>
                )}
              </div>

              <div className="pdp-highlight">
                <span className="pdp-highlight-left">
                  <span className="pdp-highlight-icon" aria-hidden="true">
                    <Award size={17} />
                  </span>
                  <span>{p.badge || "Pilihan Segar PASARI"}</span>
                </span>
                <span className="pdp-highlight-meta">Kualitas terkurasi</span>
              </div>

              <div className="pdp-assurance-banner">
                <span className="pdp-assurance-left">
                  <ShieldCheck size={20} />
                  <span>PASARI<br />Fresh</span>
                </span>
                <span className="pdp-assurance-right">
                  <b>Jaminan segar &amp; pengemasan higienis</b>
                  <small>Siap kirim same-day, terjadwal, atau ambil di toko tanpa ongkir.</small>
                </span>
              </div>

              <div className="pdp-buy-row">
                <div className="pdp-qty-stepper" aria-label="Atur jumlah">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah"
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    disabled={soldOut || qty <= 1}
                  >
                    <Minus size={16} />
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    aria-label="Tambah jumlah"
                    onClick={() => setQty(Math.min(limit, qty + 1))}
                    disabled={soldOut || qty >= limit}
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary pdp-add-btn"
                  disabled={soldOut}
                  onClick={() => {
                    add(p, Math.min(qty, limit));
                    setAdded(true);
                    window.setTimeout(() => setAdded(false), 1500);
                  }}
                >
                  {added ? <Check size={18} /> : <Plus size={18} />}
                  <span>
                    {soldOut
                      ? "Stok habis"
                      : added
                        ? "Ditambahkan"
                        : "Tambah"}
                  </span>
                </button>
              </div>

              {(soldOut || lowStock) && (
                <p className={`pdp-stock-note ${soldOut ? "is-out" : "is-low"}`}>
                  {soldOut ? "Stok sedang habis." : `${lowStock}.`}
                </p>
              )}

              <details className="pdp-accordion">
                <summary>
                  <span>Tentang kemasannya</span>
                  <ChevronDown size={17} className="pdp-acc-chevron" />
                </summary>
                <div className="pdp-accordion-body">
                  <p>
                    Dikemas rapi dengan segel aman agar kesegaran, kebersihan, dan kualitas{" "}
                    <b>{p.name}</b> tetap terjaga hingga sampai di tangan Anda.
                  </p>
                </div>
              </details>

              <ul className="pdp-highlights-list">
                <li>
                  <Truck size={18} />
                  <span>
                    <b>Dikirim dari gudang PASARI.</b> Ongkir dihitung dari alamat Anda saat checkout.
                  </span>
                </li>
                <li>
                  <ShieldCheck size={18} />
                  <span>
                    <b>Pembayaran mudah.</b> Bayar dengan transfer bank, e-wallet, atau QRIS.
                  </span>
                </li>
                <li>
                  <Store size={18} />
                  <span>
                    <b>Mau lihat langsung?</b> Mampir ke gerai PASARI Bintaro atau Cilandak.{" "}
                    <Link href="/bantuan">Tanya stok</Link>
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="pdp-sections-stack">
            <details className="pdp-section-accordion" open>
              <summary>
                <span>Tentang produk ini</span>
                <span className="pdp-section-toggle" aria-hidden="true">
                  <ChevronDown size={18} />
                </span>
              </summary>
              <div className="pdp-section-body">
                <p className="pdp-section-desc">{p.description}</p>
                <p className="pdp-disclaimer">
                  <Info size={16} />
                  <span>
                    Selalu ikuti petunjuk penyimpanan, komposisi, dan tanggal kedaluwarsa pada
                    label produk yang Anda terima.
                  </span>
                </p>
              </div>
            </details>

            <details className="pdp-section-accordion" open>
              <summary>
                <span>Spesifikasi</span>
                <span className="pdp-section-toggle" aria-hidden="true">
                  <ChevronDown size={18} />
                </span>
              </summary>
              <div className="pdp-section-body">
                <div className="pdp-spec-table">
                  <div className="pdp-spec-row">
                    <span>Merek</span>
                    <b>PASARI</b>
                  </div>
                  <div className="pdp-spec-row">
                    <span>Nama produk</span>
                    <b>{p.name}</b>
                  </div>
                  <div className="pdp-spec-row">
                    <span>Kategori</span>
                    <b>{p.category}</b>
                  </div>
                  <div className="pdp-spec-row">
                    <span>Ukuran / isi</span>
                    <b>{p.unit}</b>
                  </div>
                  <div className="pdp-spec-row">
                    <span>Ketersediaan</span>
                    <b className={soldOut ? "stock-out" : "stock-demo"}>{stockStatus(p)}</b>
                  </div>
                  <div className="pdp-spec-row">
                    <span>Kode Produk</span>
                    <b>PAS-{String(p.id).padStart(4, "0")}</b>
                  </div>
                </div>
              </div>
            </details>

            <details className="pdp-section-accordion" open>
              <summary>
                <span>Pengiriman</span>
                <span className="pdp-section-toggle" aria-hidden="true">
                  <ChevronDown size={18} />
                </span>
              </summary>
              <div className="pdp-section-body">
                <div className="pdp-shipping-card">
                  <div className="pdp-shipping-head">
                    <Truck size={18} />
                    <strong>Info pengiriman</strong>
                  </div>
                  <div className="pdp-shipping-cols">
                    <div>
                      <small>Layanan pengiriman</small>
                      <p>
                        <strong>Same-day, Terjadwal &amp; Ambil Sendiri</strong>
                      </p>
                    </div>
                    <div>
                      <small>Penanganan &amp; kemasan</small>
                      <p>
                        <Package size={15} />
                        <strong>Kemasan aman &amp; higienis</strong>
                      </p>
                    </div>
                  </div>
                  <div className="pdp-shipping-notes">
                    <p>Produk segar dan kemasan cair dikemas ekstra aman sebelum dikirim.</p>
                    <p>
                      Ambil sendiri di PASARI Bintaro atau Gudang Cilandak tersedia tanpa ongkos
                      kirim.
                    </p>
                    <p>
                      Ongkir pasti tampil saat checkout. Status pesanan muncul di halaman Pesanan
                      setelah dikirim.
                    </p>
                  </div>
                  <div className="pdp-shipping-links">
                    <Link href="/checkout">Cek ongkir saat checkout</Link>
                    <Link href="/bantuan">
                      <MessageCircle size={15} />
                      <span>Tanya Tim PASARI</span>
                    </Link>
                  </div>
                </div>
              </div>
            </details>
          </div>

          <ProductReviews key={p.id} productId={p.id} productName={p.name} />

          <section className="pdp-related">
            <div className="pdp-related-head">
              <h2>Produk lainnya</h2>
              <div className="pdp-related-actions">
                <span>{relatedProducts.length} produk</span>
                <Link href="/belanja">Lihat semua</Link>
              </div>
            </div>
            <div className="product-grid pdp-related-grid home-product-rail">
              {relatedProducts.map((x) => (
                <ProductTile key={x.id} product={x} />
              ))}
            </div>
          </section>
        </div>
      </main>
      <div className="pdp-mobile-sticky-bar" role="region" aria-label="Beli produk">
        <div className="pdp-mobile-sticky-price">
          <small>
            {qty} × {p.unit}
          </small>
          <strong>{formatRupiah(p.price * qty)}</strong>
        </div>
        <button
          type="button"
          className="btn btn-primary pdp-mobile-sticky-btn"
          disabled={soldOut}
          onClick={() => {
            add(p, Math.min(qty, limit));
            setAdded(true);
            window.setTimeout(() => setAdded(false), 1500);
          }}
        >
          {added ? <Check size={17} /> : null}
          <span>{soldOut ? "Stok habis" : added ? "Ditambahkan" : "Tambah"}</span>
        </button>
      </div>
      <SiteFooter />
    </>
  );
}
