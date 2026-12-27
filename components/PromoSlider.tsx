"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

const SLIDES = [
  {
    id: "tentang-pasari",
    badge: "LEBIH HEMAT DI PASARI",
    title: "Harga pasar harian, langsung ke dapurmu.",
    desc: "Mulai dari sayur segar, buah pilihan, daging, hingga sembako dengan harga transparan dan pengiriman fleksibel.",
    cta: "Lihat promo",
    href: "/promo",
    tone: "is-forest",
  },
  {
    id: "harga-pasar",
    badge: "HARGA PASAR JAYA",
    title: "20+ Sayur & Buah Segar Pilihan Setiap Hari",
    desc: "Kangkung, bayam, kentang Dieng, semangka, hingga alpukat mentega harga bersahabat.",
    cta: "Belanja sayur",
    href: "/kategori/sayur",
    tone: "is-green",
  },
  {
    id: "daging-halal",
    badge: "FRESH & HALAL",
    title: "Ayam Karkas, Potongan & Bebek Langsung dari Pabrik",
    desc: "Boneless dada, paha, ceker, ayam kampung, hingga bebek potong siap kirim setiap hari.",
    cta: "Lihat daging",
    href: "/kategori/daging",
    tone: "is-dark",
  },
] as const;

/** Swipeable and clickable 3-slide promo & ad carousel for the homepage. */
export function PromoSlider() {
  const railRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollToSlide = (index: number) => {
    const el = railRef.current;
    if (!el) return;
    const bounded = (index + SLIDES.length) % SLIDES.length;
    el.scrollTo({ left: bounded * el.clientWidth, behavior: "smooth" });
    setActiveIndex(bounded);
  };

  const handleScroll = () => {
    const el = railRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < SLIDES.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <section className="container home-ad-wrap" aria-label="Promo spesial PASARI">
      <div className="promo-slider-shell">
        <div
          ref={railRef}
          className="promo-slider-track"
          onScroll={handleScroll}
          role="region"
          aria-roledescription="carousel"
        >
          {SLIDES.map((s) => (
            <Link key={s.id} href={s.href} className={`home-ad-banner promo-slide ${s.tone}`}>
              <div className="home-ad-badge">{s.badge}</div>
              <div className="home-ad-copy">
                <h2>{s.title}</h2>
                <p>{s.desc}</p>
              </div>
              <span className="home-ad-cta">
                {s.cta} <ArrowRight size={15} />
              </span>
            </Link>
          ))}
        </div>

        <button
          type="button"
          className="promo-slider-arrow is-prev"
          aria-label="Promo sebelumnya"
          onClick={() => scrollToSlide(activeIndex - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          className="promo-slider-arrow is-next"
          aria-label="Promo berikutnya"
          onClick={() => scrollToSlide(activeIndex + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="promo-slider-dots" role="tablist" aria-label="Pilih slide promo">
        {SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={activeIndex === idx}
            aria-label={`Slide ${idx + 1}: ${s.badge}`}
            className={activeIndex === idx ? "is-active" : ""}
            onClick={() => scrollToSlide(idx)}
          />
        ))}
      </div>
    </section>
  );
}
