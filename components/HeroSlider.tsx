"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

const SLIDES = [
  {
    id: "keluarga",
    titleTop: "Segar Setiap Hari,",
    titleEm: "Untuk",
    titleHighlight: "Keluarga",
    description:
      "Dapatkan sayur, buah, daging, dan kebutuhan dapur harian langsung ke rumah Anda dengan pengiriman same-day atau terjadwal.",
    ctaLabel: "Belanja Sekarang",
    ctaHref: "/belanja",
    imageSrc: "/asset/hero-pasari-bag.webp",
    imageAlt: "Tas belanja PASARI berisi sayur, buah, dan kebutuhan dapur segar",
  },
  {
    id: "bisnis",
    titleTop: "Pasokan Segar,",
    titleEm: "Untuk",
    titleHighlight: "Bisnis Anda",
    description:
      "Suplai bahan pangan harian untuk restoran, kafe, katering, dan dapur usaha dengan harga grosir transparan dan pengiriman tepat waktu.",
    ctaLabel: "Buka PASARI Business",
    ctaHref: "/business",
    imageSrc: "/asset/hero-pasari-business.webp",
    imageAlt: "Kurir dan mitra restoran PASARI Business dengan armada pengiriman",
  },
] as const;

export function HeroSlider() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused]);

  const slide = SLIDES[active];

  return (
    <div
      className="home-intro home-intro-fresh"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <section className="hero container hero-v2 hero-fresh">
        <div className="hero-content">
          <h1>
            {slide.titleTop}
            <br />
            {slide.titleEm} <em>{slide.titleHighlight}</em>
          </h1>
          <p className="hero-fresh-desc">{slide.description}</p>
          <div className="hero-buttons">
            <Link className="btn btn-primary" href={slide.ctaHref}>
              {slide.ctaLabel} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
        <div className="hero-photo hero-fresh-photo">
          <Image
            key={slide.id}
            src={slide.imageSrc}
            alt={slide.imageAlt}
            width={1024}
            height={700}
            priority
            sizes="(max-width: 640px) 92vw, 48vw"
          />
        </div>
      </section>

      <div className="hero-fresh-dots" role="tablist" aria-label="Pilih slide hero">
        {SLIDES.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active === idx}
            aria-label={`Slide ${idx + 1}: ${item.titleHighlight}`}
            className={`hero-fresh-dot ${active === idx ? "is-active" : ""}`}
            onClick={() => setActive(idx)}
          />
        ))}
      </div>
    </div>
  );
}
