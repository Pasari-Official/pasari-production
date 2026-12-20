"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Gift,
  Leaf,
  MapPin,
  Minus,
  Plus,
  ShoppingBasket,
  Sparkles,
  Store,
  Trash2,
  Truck,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { DeliveryLocationModal } from "@/components/DeliveryLocationModal";
import { useShop } from "@/components/ShopProvider";
import { formatRupiah } from "@/lib/data";
import { SHIPPING_FEE } from "@/lib/checkout-utils";
import {
  DELIVERY_LOCATION_EVENT,
  readSavedLocation,
  saveDeliveryLocation,
  type DeliveryLocation,
} from "@/lib/delivery-location";
import { maxQty as getMaxQty } from "@/lib/stock";

export default function Cart() {
  const { items, change, remove, subtotal, count, hydrated } = useShop();
  const [location, setLocation] = useState<DeliveryLocation | null>(null);
  const [locOpen, setLocOpen] = useState(false);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const sync = () => setLocation(readSavedLocation());
    sync();
    window.addEventListener(DELIVERY_LOCATION_EVENT, sync);
    return () => window.removeEventListener(DELIVERY_LOCATION_EVENT, sync);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean }) => {
        if (!cancelled) setAuthenticated(Boolean(d.authenticated));
      })
      .catch(() => {
        if (!cancelled) setAuthenticated(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const isPickup = location?.mode === "pickup" && Boolean(location.pickupId);
  const shipping = isPickup ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;
  const checkoutHref = authenticated ? "/checkout" : "/portal?next=/checkout&reason=checkout";
  const checkoutLabel = authenticated ? "Lanjut ke checkout" : "Masuk untuk bayar";
  const freeThreshold = 300000;
  const remainingForThreshold = Math.max(0, freeThreshold - subtotal);
  const thresholdPct = Math.min(100, Math.round((subtotal / freeThreshold) * 100));

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="container page-wrap cart-page">
        <div className="cart-top-bar">
          <h1>
            Keranjang <span>({count})</span>
          </h1>
          <Link href="/belanja" className="cart-continue-top">
            Lanjut belanja <ArrowRight size={16} />
          </Link>
        </div>

        {!hydrated ? (
          <div className="loading-panel">Memuat keranjang belanja…</div>
        ) : items.length === 0 ? (
          <div className="empty-state cart-empty">
            <ShoppingBasket size={40} />
            <h2>Keranjangmu masih kosong</h2>
            <p>Temukan kebutuhan dapur dan rumah tangga favoritmu.</p>
            <Link className="btn btn-primary" href="/belanja">
              Mulai belanja <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <>
            <div className="cart-info-banner">
              <div className="cart-info-banner-main">
                <span className="cart-info-banner-icon" aria-hidden="true">
                  {isPickup ? <Store size={19} /> : <MapPin size={19} />}
                </span>
                <div>
                  <b>
                    {location?.label
                      ? `Lokasi pengiriman: ${location.label}`
                      : "Pilih lokasi pengiriman atau ambil sendiri."}
                  </b>
                  <small>
                    {isPickup
                      ? "Ambil sendiri di gerai PASARI aktif tanpa ongkos kirim (Rp0)."
                      : "Tersedia Same-Day, Terjadwal, atau Ambil Sendiri di PASARI Bintaro & Cilandak tanpa ongkir."}
                  </small>
                </div>
              </div>
              <button
                type="button"
                className="cart-info-banner-cta"
                onClick={() => setLocOpen(true)}
              >
                <span>{location ? "Ubah lokasi" : "Pilih lokasi"}</span>
                <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="cart-layout-zero">
              <section className="cart-items-card" aria-label="Daftar produk di keranjang">
                {items.map((i) => {
                  const limit = getMaxQty(i.product);
                  const lineSavings =
                    i.product.oldPrice && i.product.oldPrice > i.product.price
                      ? (i.product.oldPrice - i.product.price) * i.qty
                      : 0;
                  return (
                    <article className="cart-row-zero" key={i.product.id}>
                      <div className="cart-row-top">
                        <Link
                          href={`/produk/${i.product.slug}`}
                          className={`cart-thumb-zero ${i.product.tone}`}
                        >
                          <Image
                            src={i.product.image}
                            alt={i.product.name}
                            width={180}
                            height={180}
                            sizes="84px"
                          />
                        </Link>
                        <div className="cart-row-details">
                          <div className="cart-row-head">
                            <div>
                              <Link href={`/produk/${i.product.slug}`} className="cart-row-title">
                                {i.product.name}
                              </Link>
                              <div className="cart-row-meta">{i.product.unit}</div>
                              <div className="cart-row-unit-price">
                                {formatRupiah(i.product.price)}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="cart-row-trash"
                              aria-label={`Hapus ${i.product.name} dari keranjang`}
                              onClick={() => remove(i.product.id)}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>

                          <div className="cart-row-subbox">
                            <span className="cart-row-subbox-label">
                              <Leaf size={14} />
                              <span>{i.product.badge || "Pilihan Segar PASARI"}</span>
                            </span>
                            <b>
                              {lineSavings > 0
                                ? `Hemat ${formatRupiah(lineSavings)}`
                                : "Kualitas terkurasi setiap hari"}
                            </b>
                            <small>Dikemas higienis dari gudang PASARI sebelum dikirim.</small>
                          </div>
                        </div>
                      </div>

                      <div className="cart-row-bottom">
                        <div className="cart-stepper-zero" aria-label={`Atur jumlah ${i.product.name}`}>
                          <button
                            type="button"
                            onClick={() => change(i.product.id, i.qty - 1)}
                            aria-label="Kurangi jumlah"
                          >
                            <Minus size={15} />
                          </button>
                          <span>{i.qty}</span>
                          <button
                            type="button"
                            disabled={i.qty >= limit}
                            onClick={() => change(i.product.id, i.qty + 1)}
                            aria-label="Tambah jumlah"
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                        <strong className="cart-row-line-total">
                          {formatRupiah(i.product.price * i.qty)}
                        </strong>
                      </div>
                    </article>
                  );
                })}
              </section>

              <aside className="cart-sidebar-zero">
                <div className="cart-summary-zero">
                  <h2>Ringkasan belanja</h2>
                  <div className="cart-summary-line">
                    <span>Subtotal produk ({count} item)</span>
                    <strong>{formatRupiah(subtotal)}</strong>
                  </div>

                  <div className="cart-promo-box is-green">
                    <Gift size={18} />
                    <div>
                      <b>
                        {isPickup
                          ? "Gratis ongkir ambil di toko aktif"
                          : "Same-day, Terjadwal & Ambil Sendiri"}
                      </b>
                      <p>
                        {isPickup
                          ? `Pesanan akan disiapkan di ${location?.label ?? "gerai PASARI"} dengan ongkos kirim Rp0.`
                          : "Pilih ambil sendiri di PASARI Bintaro atau Gudang Cilandak saat checkout untuk gratis ongkir."}
                      </p>
                    </div>
                  </div>

                  <div className="cart-promo-box is-amber">
                    <Sparkles size={17} />
                    <div>
                      <b>
                        {isPickup
                          ? "Estimasi pengiriman: Gratis (Rp0)"
                          : `Estimasi pengiriman reguler: ${formatRupiah(shipping)}`}
                      </b>
                      <span> · Total {formatRupiah(total)}</span>
                    </div>
                  </div>

                  <p className="cart-summary-caption">
                    {authenticated
                      ? "Akun PASARI aktif. Pilih alamat, jadwal kirim, dan pembayaran di halaman berikutnya."
                      : "Setelah masuk, pilih alamat dan bayar di halaman ini."}
                  </p>

                  <Link href={checkoutHref} className="btn btn-primary cart-checkout-btn">
                    <span>{checkoutLabel}</span>
                    <ArrowRight size={17} />
                  </Link>
                </div>

                <div className="cart-shipping-card">
                  <div className="cart-shipping-card-head">
                    <Truck size={17} />
                    <b>Pengiriman PASARI Jabodetabek</b>
                  </div>
                  <p>
                    Estimasi ongkir reguler {formatRupiah(SHIPPING_FEE)}, atau Rp0 dengan opsi
                    Ambil Sendiri di PASARI Bintaro &amp; Gudang Cilandak.
                  </p>
                  <div className="cart-shipping-progress" aria-hidden="true">
                    <span style={{ width: `${thresholdPct}%` }} />
                  </div>
                  <small>
                    {remainingForThreshold === 0
                      ? "Belanjaanmu sudah mencapai Rp300.000 untuk layanan prioritas."
                      : `Tambah belanja ${formatRupiah(remainingForThreshold)} lagi untuk mencapai Rp300.000.`}
                  </small>
                </div>
              </aside>
            </div>
          </>
        )}
      </main>

      {hydrated && items.length > 0 && (
        <div className="cart-mobile-checkout-bar">
          <div>
            <small>Subtotal · {isPickup ? "gratis ongkir" : "ongkir di checkout"}</small>
            <b>{formatRupiah(subtotal)}</b>
          </div>
          <Link href={checkoutHref} className="btn btn-primary">
            {checkoutLabel} <ArrowRight size={16} />
          </Link>
        </div>
      )}

      <DeliveryLocationModal
        open={locOpen}
        onClose={() => setLocOpen(false)}
        onSelect={(loc) => {
          setLocation(loc);
          saveDeliveryLocation(loc);
        }}
      />

      <SiteFooter />
    </>
  );
}
