import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Leaf,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ProductTile } from "@/components/ProductTile";
import { PromoSlider } from "@/components/PromoSlider";
import { SectionTitle } from "@/components/SectionTitle";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const revalidate = 300;

export default async function Home() {
  const { categories, products } = await getCatalog();

  const sayurProducts = products
    .filter((p) => p.category === "Sayur" || p.category.includes("Sayur"))
    .slice(0, 8);
  const buahProducts = products
    .filter((p) => p.category === "Buah" || p.category.includes("Buah"))
    .slice(0, 8);
  const dagingProducts = products
    .filter(
      (p) =>
        p.category === "Daging" ||
        p.category === "Protein" ||
        p.category.includes("Daging") ||
        p.category.includes("Ikan")
    )
    .slice(0, 8);
  const dapurProducts = products
    .filter(
      (p) =>
        p.category === "Bumbu" ||
        p.category === "Sembako" ||
        p.category.includes("Sembako") ||
        p.category.includes("Telur")
    )
    .slice(0, 8);

  return (
    <>
      <SiteHeader />
      <main id="main-content">
        <div className="home-intro-band">
          <section className="hero container hero-v2">
            <div className="hero-content">
              <div className="eyebrow">
                <i /> TOKO KEBUTUHAN HARIAN
              </div>
              <h1>Segar Setiap Hari</h1>
              <p>untuk Keluarga</p>
              <div className="hero-buttons">
                <Link className="btn btn-primary" href="/belanja">
                  Belanja Sekarang <ChevronRight size={16} />
                </Link>
                <Link className="btn btn-quiet" href="/belanja">
                  Jelajahi produk <ArrowUpRight size={16} />
                </Link>
              </div>
              <div className="hero-proof">
                <span>
                  <CheckCircle2 size={16} /> Pilihan produk terkurasi
                </span>
                <span>
                  <Truck size={16} /> Same-day &amp; terjadwal*
                </span>
              </div>
              <small className="hero-disclaimer">
                *Ketersediaan mengikuti area dan slot operasional.
              </small>
            </div>
            <div className="hero-photo">
              <Image
                src="/asset/hero-produce.webp"
                alt="Pilihan sayur, buah, dan protein segar PASARI"
                width={1024}
                height={538}
                priority
                sizes="(max-width: 640px) 50vw, 45vw"
              />
              <div className="hero-photo-card">
                <span className="fresh-mark">✳</span>
                <div>
                  <b>Segar. Dekat.</b>
                  <small>Untuk kebutuhan setiap hari.</small>
                </div>
              </div>
              <div className="hero-photo-label">PILIHAN BAIK UNTUK MEJA MAKANMU</div>
            </div>
          </section>

          <section className="trust-row">
            <div className="container trust-grid">
              <div>
                <ShieldCheck />
                <span>
                  <b>Produk pilihan</b>
                  <small>Dikurasi untuk kualitas</small>
                </span>
              </div>
              <div>
                <Truck />
                <span>
                  <b>Pengiriman fleksibel</b>
                  <small>Same-day atau terjadwal</small>
                </span>
              </div>
              <div>
                <Clock3 />
                <span>
                  <b>Belanja praktis</b>
                  <small>Dalam satu tempat</small>
                </span>
              </div>
              <div>
                <PackageCheck />
                <span>
                  <b>Disiapkan dengan rapi</b>
                  <small>Untuk sampai lebih baik</small>
                </span>
              </div>
            </div>
          </section>
        </div>

        <section className="section container" id="kategori">
          <SectionTitle
            eyebrow="JELAJAHI KEBUTUHANMU"
            title="Mau belanja apa?"
            link="/belanja"
            linkText="Semua kategori"
          />
          <div className="category-grid category-grid-v2">
            {categories.map((c) => (
              <Link href={`/kategori/${c.slug}`} className="category-card" key={c.slug}>
                <span>{c.icon}</span>
                <div>
                  <b>{c.name}</b>
                </div>
                <i>
                  <ArrowUpRight size={16} />
                </i>
              </Link>
            ))}
          </div>
        </section>

        <PromoSlider />

        {sayurProducts.length > 0 && (
          <section className="section section-soft">
            <div className="container">
              <SectionTitle
                eyebrow="SAYUR SEGAR"
                title="Sayuran pilihan hari ini"
                description="Dipetik segar untuk masakan harian keluarga."
                link="/kategori/sayur"
                linkText="Lihat semua"
              />
              <div className="product-grid home-product-rail">
                {sayurProducts.map((p) => (
                  <ProductTile key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {buahProducts.length > 0 && (
          <section className="section">
            <div className="container">
              <SectionTitle
                eyebrow="BUAH SEGAR"
                title="Buah manis &amp; bernutrisi"
                description="Pilihan buah lokal dan impor untuk camilan sehat."
                link="/kategori/buah"
                linkText="Lihat semua"
              />
              <div className="product-grid home-product-rail">
                {buahProducts.map((p) => (
                  <ProductTile key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {dagingProducts.length > 0 && (
          <section className="section section-soft">
            <div className="container">
              <SectionTitle
                eyebrow="DAGING &amp; PROTEIN"
                title="Ayam, bebek, ikan &amp; telur"
                description="Langsung dari supplier terpercaya, higienis dan halal."
                link="/kategori/daging"
                linkText="Lihat semua"
              />
              <div className="product-grid home-product-rail">
                {dagingProducts.map((p) => (
                  <ProductTile key={p.id} product={p} />
                ))}
              </div>
            </div>
          </section>
        )}

        {dapurProducts.length > 0 && (
          <section className="section">
            <div className="container">
              <SectionTitle
                eyebrow="BUMBU &amp; SEMBAKO"
                title="Stok lengkap dapurmu"
                description="Beras, cabai, bawang, dan kebutuhan pokok dalam satu tempat."
                link="/belanja"
                linkText="Lihat semua"
              />
              <div className="product-grid home-product-rail">
                {dapurProducts.map((p) => (
                  <ProductTile key={p.id} product={p} />
                ))}
              </div>
              <Link href="/belanja" className="home-all-products-btn">
                Lihat semua produk <ArrowRight size={16} />
              </Link>
            </div>
          </section>
        )}

        <section className="section container" id="tentang">
          <SectionTitle eyebrow="KENAPA PASARI" title="Belanja yang terasa lebih dekat" />
          <div className="benefit-grid">
            <article>
              <Leaf />
              <b>Pilihan yang diperhatikan</b>
              <p>Produk disajikan dengan informasi yang jelas agar kamu lebih nyaman memilih.</p>
            </article>
            <article>
              <Truck />
              <b>Pengiriman lebih fleksibel</b>
              <p>Pilih pengiriman hari yang sama atau jadwalkan sesuai ketersediaan.</p>
            </article>
            <article>
              <ShieldCheck />
              <b>Pengalaman yang sederhana</b>
              <p>Temukan kebutuhan, atur pesanan, dan lanjutkan checkout dengan aman.</p>
            </article>
          </div>
        </section>

        <section className="business-strip" id="bisnis">
          <div className="container business-strip-inner">
            <div>
              <span className="eyebrow">UNTUK KEBUTUHAN USAHA</span>
              <h2>Belanja untuk bisnis juga lebih mudah.</h2>
              <p>
                Warung, restoran, katering, dan usaha kuliner dapat mengenal layanan PASARI
                Business.
              </p>
            </div>
            <Link className="btn btn-primary" href="/bantuan">
              Hubungi PASARI <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
