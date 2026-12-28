import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Headphones, Leaf, RefreshCw, Tag, Truck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { HeroSlider } from "@/components/HeroSlider";
import { ProductTile } from "@/components/ProductTile";
import { SectionTitle } from "@/components/SectionTitle";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { alternates: { canonical: "/" } };
export const revalidate = 300;

export default async function Home() {
  const { products } = await getCatalog();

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
        <HeroSlider />

        <section className="home-quick-strip container" aria-label="Kategori belanja">
            <div className="quick-cat-grid">
              {[
                { slug: "sayur", label: "Sayur Segar", emoji: "🥬" },
                { slug: "buah", label: "Buah Pilihan", emoji: "🍎" },
                { slug: "daging", label: "Daging & Ikan", emoji: "🥩" },
                { slug: "bumbu", label: "Bumbu Dapur", emoji: "🧄" },
                { slug: "sembako", label: "Sembako", emoji: "🌾" },
                { slug: "protein", label: "Protein & Telur", emoji: "🥚" },
                { slug: "frozen", label: "Frozen Food", emoji: "🧊" },
              ].map((item) => (
                <Link key={item.slug} href={`/belanja?kategori=${item.slug}`} className="quick-cat-card">
                  <span className="quick-cat-icon" aria-hidden="true">{item.emoji}</span>
                  <span className="quick-cat-label">{item.label}</span>
                </Link>
              ))}
              <Link href="/belanja" className="quick-cat-card quick-cat-all">
                <span className="quick-cat-icon quick-cat-icon-all" aria-hidden="true">⊞</span>
                <span className="quick-cat-label">Semua Kategori</span>
              </Link>
            </div>
          </section>

          <section className="home-promo-trio container" aria-label="Promo pilihan">
            <div className="promo-trio-grid">
              <div className="promo-trio-card promo-trio-green">
                <div className="promo-trio-copy">
                  <span className="promo-trio-tag">Promo Hari Ini</span>
                  <h3>Hemat hingga 40%</h3>
                  <p>Untuk produk pilihan</p>
                  <Link href="/promo" className="promo-trio-btn promo-btn-green">
                    Belanja Sekarang
                  </Link>
                </div>
                <span className="promo-trio-art" aria-hidden="true">🥦</span>
              </div>

              <div className="promo-trio-card promo-trio-amber">
                <div className="promo-trio-copy">
                  <span className="promo-trio-tag">Jumat Segar</span>
                  <h3>Diskon 20% Buah</h3>
                  <p>Setiap hari Jumat</p>
                  <Link href="/belanja?kategori=buah" className="promo-trio-btn promo-btn-amber">
                    Belanja Sekarang
                  </Link>
                </div>
                <span className="promo-trio-art" aria-hidden="true">🍍</span>
              </div>

              <div className="promo-trio-card promo-trio-rose">
                <div className="promo-trio-copy">
                  <span className="promo-trio-tag">Spesial Akhir Pekan</span>
                  <h3>Beli 1 Gratis 1</h3>
                  <p>Untuk kebutuhan dapur</p>
                  <Link href="/promo" className="promo-trio-btn promo-btn-rose">
                    Belanja Sekarang
                  </Link>
                </div>
                <span className="promo-trio-art" aria-hidden="true">🛒</span>
              </div>
            </div>
          </section>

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
          <SectionTitle eyebrow="KENAPA MEMILIH PASARI?" title="Belanja segar, hemat, dan terpercaya" />
          <div className="benefit-grid">
            <article>
              <Truck />
              <b>Pengiriman Cepat</b>
              <p>Same-day &amp; terjadwal langsung ke alamat Anda.</p>
            </article>
            <article>
              <Leaf />
              <b>Produk Segar &amp; Berkualitas</b>
              <p>Dipilih langsung dengan teliti setiap hari.</p>
            </article>
            <article>
              <Tag />
              <b>Harga Terbaik Terjamin</b>
              <p>Harga transparan dan hemat setiap hari.</p>
            </article>
            <article>
              <RefreshCw />
              <b>Garansi Pengembalian</b>
              <p>Proses klaim dan pengembalian mudah tanpa ribet.</p>
            </article>
            <article>
              <Headphones />
              <b>Dukungan Pelanggan 24/7</b>
              <p>Tim kami siap membantu kebutuhan belanja Anda.</p>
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
            <a
              className="btn btn-primary"
              href="https://wa.me/6282299666540?text=Halo%20PASARI%2C%20saya%20ingin%20konsultasi%20belanja%20untuk%20keperluan%20bisnis%20saya."
              target="_blank"
              rel="noopener noreferrer"
            >
              Hubungi PASARI <ArrowRight size={16} />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
