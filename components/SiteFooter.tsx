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
