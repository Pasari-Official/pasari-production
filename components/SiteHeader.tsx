"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Search,
  MapPin,
  House,
  UserRound,
  Headphones,
  Globe,
  ChevronDown,
  ShoppingBasket,
  BadgePercent,
  ClipboardList,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Sprout,
  Apple,
  Beef,
  Wheat,
  Plus,
  X,
} from "lucide-react";
import { useShop } from "@/components/ShopProvider";
import { formatRupiah } from "@/lib/data";
import { DeliveryLocationModal } from "@/components/DeliveryLocationModal";
import {
  DELIVERY_LOCATION_EVENT,
  readSavedLocation,
  saveDeliveryLocation,
  type DeliveryLocation,
} from "@/lib/delivery-location";

/** Storefront header + mobile bottom navigation inspired by modern grocery UX. */
export function SiteHeader() {
  const { count, subtotal, categories, products, add } = useShop();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [locationLabel, setLocationLabel] = useState("");
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => {
      const saved = readSavedLocation();
      setLocationLabel(saved?.label ?? "");
    };
    sync();
    window.addEventListener(DELIVERY_LOCATION_EVENT, sync);
    return () => window.removeEventListener(DELIVERY_LOCATION_EVENT, sync);
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled((prev) => {
          if (!prev && y > 72) return true;
          if (prev && y < 16) return false;
          return prev;
        });
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { authenticated?: boolean; customer?: { fullName?: string } | null }) => {
        if (!cancelled) {
          setCustomerName(d.authenticated && d.customer?.fullName ? d.customer.fullName.split(" ")[0] : null);
        }
      })
      .catch(() => {
        if (!cancelled) setCustomerName(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const handleSelectLocation = (location: DeliveryLocation) => {
    setLocationLabel(location.label);
    saveDeliveryLocation(location);
  };

  useEffect(() => {
    if (!catOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCatOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [catOpen]);

  useEffect(() => {
    if (!searchFocused) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      if (!inDesktop && !inMobile) setSearchFocused(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchFocused(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [searchFocused]);

  const hasCart = count > 0;
  const isProductPage = pathname.startsWith("/produk/");
  const isAccountOrOrders = pathname.startsWith("/akun") || pathname.startsWith("/pesanan");
  const showMobileChannels = !isAccountOrOrders;
  const active = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  const trimmedQuery = query.trim().toLowerCase();
  const searchMatches = trimmedQuery
    ? products
        .filter(
          (item) =>
            item.name.toLowerCase().includes(trimmedQuery) ||
            item.category.toLowerCase().includes(trimmedQuery) ||
            item.unit.toLowerCase().includes(trimmedQuery),
        )
        .slice(0, 6)
    : [];

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchFocused(true);
  };

  return (
    <>
      <div className="topline">
        <div className="container topline-inner">
          <Link href="/bantuan" className="topline-link">
            <Headphones size={14} />
            <span>Bantuan &amp; Chat CS</span>
          </Link>
          <span className="topline-lang">
            <Globe size={14} />
            <span>Bahasa Indonesia</span>
            <ChevronDown size={13} />
          </span>
        </div>
      </div>

      <header
        className={`site-header${isProductPage ? " is-pdp-header" : ""}${scrolled ? " is-scrolled" : ""}`}
      >
        <div className="nav-wrap">
          {isProductPage && (
            <button
              type="button"
              className="mobile-masthead-back"
              onClick={() => router.back()}
              aria-label="Kembali"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <Link href="/" className="logo" aria-label="PASARI Beranda">
            <Image
              src="/asset/pasari-logo.webp"
              alt="PASARI — Segar. Dekat. Untuk Semua."
              width={148}
              height={40}
              priority
              className="logo-img logo-desktop"
            />
            <Image
              src="/asset/pasari-mark.webp"
              alt="PASARI"
              width={32}
              height={32}
              priority
              className="logo-img logo-mobile-mark"
            />
          </Link>

          {!isAccountOrOrders && (
            <button
              type="button"
              className="mobile-masthead-loc"
              onClick={() => setLocOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={locOpen}
            >
              <MapPin size={15} />
              <span>{locationLabel || "Pilih lokasi pengiriman"}</span>
              <ChevronDown size={14} />
            </button>
          )}

          <a
            href="https://wa.me/6282299666540?text=Halo%20Admin%20PASARI%2C%20saya%20ingin%20bertanya%20mengenai%20produk%20atau%20pesanan%20saya."
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-masthead-help"
            aria-label="Chat WhatsApp CS PASARI"
          >
            <Headphones size={18} />
          </a>

          <div ref={desktopSearchRef} className="header-search-wrap">
            <form
              role="search"
              aria-label="Cari produk PASARI"
              className="header-search-form"
              onSubmit={onSearch}
            >
              <input
                type="search"
                enterKeyHint="search"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Cari sayur, buah, atau kebutuhan dapur..."
                aria-label="Cari produk"
              />
              <button type="submit" aria-label="Cari">
                <Search size={17} />
              </button>
            </form>

            {searchFocused && trimmedQuery.length > 0 && (
              <div className="header-search-dropdown" role="region" aria-label="Hasil pencarian">
                {searchMatches.length === 0 ? (
                  <p className="search-dropdown-empty">
                    Produk &ldquo;{query.trim()}&rdquo; belum ditemukan.
                  </p>
                ) : (
                  <>
                    <div className="search-dropdown-list">
                      {searchMatches.map((item) => (
                        <div key={item.id} className="search-dropdown-item">
                          <Link
                            href={`/produk/${item.slug}`}
                            className="search-dropdown-link"
                            onClick={() => setSearchFocused(false)}
                          >
                            <Image src={item.image} alt={item.name} width={44} height={44} />
                            <div>
                              <b>{item.name}</b>
                              <small>
                                {item.unit} · {formatRupiah(item.price)}
                              </small>
                            </div>
                          </Link>
                          <button
                            type="button"
                            className="search-dropdown-add"
                            aria-label={`Tambah ${item.name} ke keranjang`}
                            onClick={() => add(item, 1)}
                          >
                            <Plus size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <Link
                      href={`/belanja?q=${encodeURIComponent(query.trim())}`}
                      className="search-dropdown-all"
                      onClick={() => setSearchFocused(false)}
                    >
                      Lihat semua di katalog <ArrowRight size={14} />
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="nav-actions">
            <Link href={customerName ? "/akun" : "/portal"} className="account-action">
              <UserRound size={18} />
              <span>{customerName || "Masuk"}</span>
            </Link>
            <Link href="/keranjang" className="cart-action" aria-label={`Keranjang, ${count} item`}>
              <ShoppingBasket size={18} />
              <span>Keranjang</span>
              {count > 0 && <b className="cart-count">{count}</b>}
            </Link>
          </div>
        </div>

        <nav className="desktop-subnav" aria-label="Navigasi utama">
          <div className="container desktop-subnav-inner">
            <div className="desktop-nav">
              <Link href="/" className={active("/") ? "is-active" : ""}>
                Beranda
              </Link>
              <Link href="/belanja" className={active("/belanja") ? "is-active" : ""}>
                Semua produk
              </Link>
              <Link href="/promo" className={active("/promo") ? "is-active" : ""}>
                Promo
              </Link>
              <Link href="/pesanan" className={active("/pesanan") ? "is-active" : ""}>
                Pesanan
              </Link>
              <Link href="/business" className={active("/business") ? "is-active" : ""}>
                PASARI Business
              </Link>
              <div ref={catRef} className="desktop-cat-wrap">
                <button
                  type="button"
                  className={`desktop-cat-trigger ${active("/kategori") ? "is-active" : ""}`}
                  aria-expanded={catOpen}
                  aria-haspopup="menu"
                  onClick={() => setCatOpen((prev) => !prev)}
                >
                  <span>Kategori</span>
                  <ChevronDown size={15} className={catOpen ? "is-open" : ""} />
                </button>
                {catOpen && (
                  <div className="desktop-cat-menu" role="menu">
                    <div className="desktop-cat-head">
                      <strong>Mau belanja apa?</strong>
                      <button
                        type="button"
                        className="desktop-cat-close"
                        aria-label="Tutup menu kategori"
                        onClick={() => setCatOpen(false)}
                      >
                        <X size={18} />
                      </button>
                    </div>
                    <div className="desktop-cat-grid">
                      {categories.map((c, idx) => (
                        <Link
                          key={c.slug}
                          href={`/kategori/${c.slug}`}
                          role="menuitem"
                          className="desktop-cat-item"
                          onClick={() => setCatOpen(false)}
                        >
                          <span className={`desktop-cat-badge tone-${idx % 6}`}>{c.icon}</span>
                          <span className="desktop-cat-name">{c.name}</span>
                        </Link>
                      ))}
                    </div>
                    <div className="desktop-cat-foot">
                      <Link
                        href="/belanja"
                        className="desktop-cat-all"
                        onClick={() => setCatOpen(false)}
                      >
                        Semua produk <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <button
              type="button"
              className="desktop-delivery-link"
              onClick={() => setLocOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={locOpen}
            >
              <MapPin size={16} />
              <span className="desktop-delivery-label">
                {locationLabel || (hasCart ? "Atur lokasi pengiriman" : "Pilih lokasi pengiriman")}
              </span>
              <ChevronDown size={15} />
            </button>
          </div>
        </nav>

        {showMobileChannels && (
          <div className="mobile-top-controls">
            <div ref={mobileSearchRef} className="mobile-search-wrap">
              <form
                role="search"
                aria-label="Cari sayur, buah, atau kebutuhan lain"
                className="mobile-search-bar"
                onSubmit={onSearch}
              >
                <Search size={17} />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  placeholder="Cari sayur, buah, atau kebutuhan lain.."
                  aria-label="Cari produk"
                />
                {query ? (
                  <button
                    type="button"
                    className="mobile-search-clear"
                    aria-label="Hapus pencarian"
                    onClick={() => setQuery("")}
                  >
                    <X size={15} />
                  </button>
                ) : (
                  <button type="submit" className="mobile-search-arrow" aria-label="Cari">
                    <ArrowRight size={17} />
                  </button>
                )}
              </form>

              {searchFocused && trimmedQuery.length > 0 && (
                <div className="header-search-dropdown is-mobile" role="region" aria-label="Hasil pencarian">
                  {searchMatches.length === 0 ? (
                    <p className="search-dropdown-empty">
                      Produk &ldquo;{query.trim()}&rdquo; belum ditemukan.
                    </p>
                  ) : (
                    <>
                      <div className="search-dropdown-list">
                        {searchMatches.map((item) => (
                          <div key={item.id} className="search-dropdown-item">
                            <Link
                              href={`/produk/${item.slug}`}
                              className="search-dropdown-link"
                              onClick={() => setSearchFocused(false)}
                            >
                              <Image src={item.image} alt={item.name} width={44} height={44} />
                              <div>
                                <b>{item.name}</b>
                                <small>
                                  {item.unit} · {formatRupiah(item.price)}
                                </small>
                              </div>
                            </Link>
                            <button
                              type="button"
                              className="search-dropdown-add"
                              aria-label={`Tambah ${item.name} ke keranjang`}
                              onClick={() => add(item, 1)}
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                      <Link
                        href={`/belanja?q=${encodeURIComponent(query.trim())}`}
                        className="search-dropdown-all"
                        onClick={() => setSearchFocused(false)}
                      >
                        Lihat semua di katalog <ArrowRight size={14} />
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="mobile-channels" role="navigation" aria-label="Kategori cepat">
              <Link
                href="/belanja"
                className={`mobile-channel ${pathname === "/" || active("/belanja") ? "is-active" : ""}`}
              >
                <ShoppingBag size={21} />
                <span>Semua</span>
              </Link>
              <Link
                href="/kategori/sayur"
                className={`mobile-channel ${active("/kategori/sayur") ? "is-active" : ""}`}
              >
                <Sprout size={21} />
                <span>Sayur</span>
              </Link>
              <Link
                href="/kategori/buah"
                className={`mobile-channel ${active("/kategori/buah") ? "is-active" : ""}`}
              >
                <Apple size={21} />
                <span>Buah</span>
              </Link>
              <Link
                href="/kategori/daging"
                className={`mobile-channel ${active("/kategori/daging") ? "is-active" : ""}`}
              >
                <Beef size={21} />
                <span>Daging</span>
              </Link>
              <Link
                href="/kategori/sembako"
                className={`mobile-channel ${active("/kategori/sembako") ? "is-active" : ""}`}
              >
                <Wheat size={21} />
                <span>Sembako</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      <DeliveryLocationModal
        open={locOpen}
        onClose={() => setLocOpen(false)}
        onSelect={handleSelectLocation}
      />

      {count > 0 && !active("/keranjang") && !active("/checkout") && !isProductPage && (
        <Link href="/keranjang" className="mobile-cart-dock" aria-label={`Lihat keranjang, ${count} item, ${formatRupiah(subtotal)}`}>
          <span className="mobile-cart-dock-left">
            <span className="mobile-cart-dock-icon" aria-hidden="true">
              <ShoppingBasket size={18} />
            </span>
            <span>
              {count} item · <b>{formatRupiah(subtotal)}</b>
            </span>
          </span>
          <span className="mobile-cart-dock-cta">
            Lihat keranjang <ArrowRight size={15} />
          </span>
        </Link>
      )}

      <nav className="mobile-bottom" aria-label="Navigasi utama">
        <Link href="/" className={active("/") ? "is-active" : ""} aria-current={active("/") ? "page" : undefined}>
          <span className="mobile-nav-pill">
            <House />
          </span>
          <small>Beranda</small>
        </Link>
        <Link
          href="/promo"
          className={active("/promo") ? "is-active" : ""}
          aria-current={active("/promo") ? "page" : undefined}
        >
          <span className="mobile-nav-pill">
            <BadgePercent />
          </span>
          <small>Promo</small>
        </Link>
        <Link
          href="/keranjang"
          className={active("/keranjang") ? "is-active" : ""}
          aria-current={active("/keranjang") ? "page" : undefined}
        >
          <span className="mobile-nav-pill">
            <ShoppingBasket />
            {count > 0 && <b>{count}</b>}
          </span>
          <small>Keranjang</small>
        </Link>
        <Link
          href="/pesanan"
          className={active("/pesanan") ? "is-active" : ""}
          aria-current={active("/pesanan") ? "page" : undefined}
        >
          <span className="mobile-nav-pill">
            <ClipboardList />
          </span>
          <small>Pesanan</small>
        </Link>
        <Link
          href="/akun"
          className={active("/akun") ? "is-active" : ""}
          aria-current={active("/akun") ? "page" : undefined}
        >
          <span className="mobile-nav-pill">
            <UserRound />
          </span>
          <small>Akun</small>
        </Link>
      </nav>
    </>
  );
}
