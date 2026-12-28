"use client";

import { useState, type FormEvent } from "react";
import { Headphones, Leaf, RefreshCw, Tag, Truck } from "lucide-react";

const BENEFITS = [
  {
    icon: Truck,
    title: "Pengiriman Cepat",
    subtitle: "Same-day & terjadwal",
  },
  {
    icon: Leaf,
    title: "Produk Segar & Berkualitas",
    subtitle: "Dipilih langsung dengan teliti",
  },
  {
    icon: Tag,
    title: "Harga Terbaik Terjamin",
    subtitle: "Hemat setiap hari",
  },
  {
    icon: RefreshCw,
    title: "Garansi Pengembalian",
    subtitle: "Proses mudah tanpa ribet",
  },
  {
    icon: Headphones,
    title: "Dukungan Pelanggan 24/7",
    subtitle: "Siap membantu Anda",
  },
] as const;

export function NewsletterBanner() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <section className="why-newsletter-section container" aria-label="Keunggulan dan berlangganan">
      <h2 className="why-title">Kenapa Memilih PASARI?</h2>
      <div className="why-grid">
        {BENEFITS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="why-card">
              <span className="why-icon" aria-hidden="true">
                <Icon size={20} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <small>{item.subtitle}</small>
              </div>
            </div>
          );
        })}
      </div>

      <div className="newsletter-bar">
        <div className="newsletter-copy">
          <h3>Tetap Segar, Tetap Terupdate</h3>
          <p>
            Berlangganan untuk mendapatkan promo eksklusif, tips dapur segar, dan info terbaru
            langsung ke email Anda.
          </p>
        </div>

        {subscribed ? (
          <div className="newsletter-done" role="status">
            Terima kasih! Info promo &amp; update segar akan dikirim ke email Anda.
          </div>
        ) : (
          <form className="newsletter-form" onSubmit={handleSubmit}>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Masukkan alamat email Anda"
              aria-label="Alamat email"
            />
            <button type="submit">Langganan</button>
          </form>
        )}
      </div>
    </section>
  );
}
