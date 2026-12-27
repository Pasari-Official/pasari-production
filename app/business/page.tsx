import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, FileText, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "PASARI Business — Portal Belanja Grosir B2B",
  description:
    "Belanja grosir berulang untuk warung, restoran, katering, dan toko dengan harga kontrak, persetujuan tim, serta tagihan rapi.",
};

export default function BusinessLandingPage() {
  return (
    <div className="biz-landing">
      <div className="biz-landing-hero">
        <span className="eyebrow">PASARI BUSINESS · PORTAL B2B</span>
        <h1>Belanja grosir usaha, lebih cepat dan terkontrol.</h1>
        <p>
          Kelola pengadaan bahan baku warung, restoran, katering, dan toko dalam satu portal.
          Dilengkapi peran tim (Owner, Purchaser, Approver, Finance), harga bertingkat, dan
          invoice rapi.
        </p>
        <div className="biz-landing-actions">
          <Link href="/business/dashboard" className="btn btn-primary">
            Buka Dashboard <ArrowRight size={16} />
          </Link>
          <Link href="/business/register" className="btn btn-quiet">
            Daftarkan Usaha Baru
          </Link>
        </div>
      </div>

      <div className="biz-landing-grid">
        <article className="biz-feature-card">
          <Building2 size={22} />
          <h3>Multi-Cabang &amp; Peran Tim</h3>
          <p>Pisahkan tugas Purchaser, Approver, dan Finance sesuai struktur usaha Anda.</p>
        </article>
        <article className="biz-feature-card">
          <CheckCircle2 size={22} />
          <h3>Pesan Ulang 3 Ketukan</h3>
          <p>Simpan daftar belanja rutin dan ulangi pesanan mingguan dengan cepat.</p>
        </article>
        <article className="biz-feature-card">
          <FileText size={22} />
          <h3>Invoice &amp; PPN Rapi</h3>
          <p>Tagihan terstruktur dengan PPN 11% (dapat disesuaikan) dan rincian ongkir jelas.</p>
        </article>
        <article className="biz-feature-card">
          <ShieldCheck size={22} />
          <h3>Batas Persetujuan</h3>
          <p>Pesanan di atas nominal batas otomatis masuk antrean persetujuan Approver.</p>
        </article>
      </div>
    </div>
  );
}
