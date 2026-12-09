"use client";

import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Keep production diagnostics in the hosting platform's error reporting pipeline.
    console.error("PASARI route error", error);
  }, [error]);

  return (
    <main id="main-content" className="container page-wrap">
      <section className="empty-state">
        <span className="eyebrow">TERJADI GANGGUAN</span>
        <h1>Halaman belum dapat ditampilkan.</h1>
        <p>Coba muat ulang halaman. Data keranjang yang tersimpan di perangkat tidak dihapus saat mencoba lagi.</p>
        <button type="button" className="btn btn-primary" onClick={() => reset()}>Coba lagi</button>
      </section>
    </main>
  );
}
