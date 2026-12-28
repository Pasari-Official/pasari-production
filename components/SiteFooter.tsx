import Link from "next/link";
import Image from "next/image";
import { ChevronDown, MapPin, MessageCircle, ShieldCheck } from "lucide-react";

/** Storefront footer inspired by modern grocery layout with quick links and payment info. */
export function SiteFooter() {
  return (
    <footer className="pasari-footer">
      <div className="container pasari-footer-grid">
        <div className="pasari-footer-brand">
          <Link href="/" className="logo" aria-label="PASARI Beranda">
            <Image
              src="/asset/pasari-logo.webp"
              alt="PASARI — Segar. Dekat. Untuk Semua."
              width={136}
              height={36}
              className="logo-img logo-img-footer"
            />
          </Link>
          <p>
            Belanja kebutuhan harian segar untuk rumah dan usaha. Pengiriman fleksibel same-day atau
            terjadwal.
          </p>
          <span className="pasari-footer-address">
            <MapPin size={15} />
            <span>Jabodetabek · Pengiriman Segar Setiap Hari</span>
          </span>
        </div>

        <nav className="pasari-footer-links" aria-label="Tautan bantuan">
          <Link href="/belanja">Semua produk</Link>
          <Link href="/kategori/sayur">Sayur</Link>
          <Link href="/kategori/buah">Buah</Link>
          <Link href="/kategori/daging">Daging</Link>
          <Link href="/kategori/bumbu">Bumbu</Link>
          <Link href="/kategori/sembako">Sembako</Link>
          <Link href="/pesanan">Pesanan saya</Link>
          <Link href="/keranjang">Keranjang</Link>
          <Link href="/bantuan">Bantuan</Link>
          <Link href="/kebijakan">Kebijakan</Link>
          <Link href="/#tentang">Tentang PASARI</Link>
          <Link href="/#bisnis">PASARI Business</Link>
        </nav>

        <div className="pasari-footer-support">
          <b>Kami siap membantu</b>
          <Link href="/bantuan" className="pasari-footer-chat">
            <MessageCircle size={16} />
            <span>Pusat Bantuan PASARI</span>
          </Link>
          <small>Layanan pelanggan setiap hari 07.00–21.00 WIB</small>
          <div className="pasari-app-download">
            <span className="pasari-app-label">Unduh Aplikasi</span>
            <div className="pasari-app-badges">
              <a
                href="#app-store"
                className="pasari-store-badge is-apple"
                aria-label="Download on the App Store"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.05.62-2.71 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.07-.52 2.71-1.3" />
                </svg>
                <span>
                  <small>Download on the</small>
                  <strong>App Store</strong>
                </span>
              </a>
              <a
                href="#google-play"
                className="pasari-store-badge is-google"
                aria-label="Get it on Google Play"
              >
                <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
                  <path fill="#4285F4" d="M3.6 2.3c-.3.3-.5.8-.5 1.4v16.6c0 .6.2 1.1.5 1.4l.1.1 9.3-9.3v-.2L3.7 2.2l-.1.1z" />
                  <path fill="#34A853" d="M16.1 15.6l-3.1-3.1v-.2l3.1-3.1.1.1 3.7 2.1c1.1.6 1.1 1.6 0 2.2l-3.7 2.1-.1-.1z" />
                  <path fill="#FBBC05" d="M16.2 15.5L13 12.3 3.6 21.7c.4.4 1 .4 1.7.1l10.9-6.3z" />
                  <path fill="#EA4335" d="M16.2 8.5L5.3 2.2c-.7-.4-1.3-.3-1.7.1L13 11.7l3.2-3.2z" />
                </svg>
                <span>
                  <small>GET IT ON</small>
                  <strong>Google Play</strong>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <details className="pasari-footer-payments">
          <summary>
            <span className="pasari-pay-summary">
              <ShieldCheck size={17} />
              <span>Pembayaran aman &amp; fleksibel</span>
            </span>
            <ChevronDown size={16} className="pasari-pay-chevron" />
          </summary>
          <div className="pasari-pay-list">
            <span>Transfer Bank</span>
            <span>QRIS</span>
            <span>E-Wallet</span>
            <span>Bayar di Tempat (COD)</span>
          </div>
        </details>

        <div className="pasari-footer-bottom">
          <span>© 2026 PASARI · Segar. Dekat. Untuk Semua.</span>
          <span>Harga dan layanan pada demo ini merupakan data simulasi.</span>
        </div>
      </div>
    </footer>
  );
}
