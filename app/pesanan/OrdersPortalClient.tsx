"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Package, Search, ShoppingBag } from "lucide-react";
import type { CustomerOrderSummary } from "@/app/akun/AccountPortalClient";
import { formatRupiah } from "@/lib/data";
import { TrackForm } from "./TrackForm";

export function OrdersPortalClient({
  authenticated,
  orders,
}: {
  authenticated: boolean;
  orders: CustomerOrderSummary[];
}) {
  const [tab, setTab] = useState<"orders" | "track">("orders");

  return (
    <main id="main-content" className="container page-wrap orders-portal-page">
      <div className="orders-portal-head">
        <h1>Pesanan &amp; pelacakan</h1>
        <p>Belanjaan dan status pengirimanmu.</p>
      </div>

      <div className="orders-tabs" role="tablist" aria-label="Menu pesanan">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "orders"}
          className={`orders-tab ${tab === "orders" ? "is-active" : ""}`}
          onClick={() => setTab("orders")}
        >
          <Package size={16} />
          <span>Pesanan saya</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "track"}
          className={`orders-tab ${tab === "track" ? "is-active" : ""}`}
          onClick={() => setTab("track")}
        >
          <Search size={16} />
          <span>Lacak kode</span>
        </button>
      </div>

      {tab === "orders" ? (
        !authenticated ? (
          <div className="orders-empty-card">
            <span className="orders-empty-icon" aria-hidden="true">
              <ShoppingBag size={28} />
            </span>
            <h2>Semua pesananmu, di sini</h2>
            <p>
              Masuk untuk melacak belanjaan dan melihat riwayat pesanan. Pelacakan dengan kode
              pesanan tersedia di tab Lacak kode.
            </p>
            <Link href="/portal?next=/pesanan" className="btn btn-primary orders-empty-cta">
              <span>Masuk ke akun</span>
              <ArrowRight size={16} />
            </Link>
            <Link href="/belanja" className="orders-empty-secondary">
              Belanja dulu
            </Link>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-empty-card">
            <span className="orders-empty-icon" aria-hidden="true">
              <ShoppingBag size={28} />
            </span>
            <h2>Belum ada pesanan</h2>
            <p>Pesanan yang kamu buat saat login akan otomatis tampil dan dapat dipantau di sini.</p>
            <Link href="/belanja" className="btn btn-primary orders-empty-cta">
              <span>Mulai belanja</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="orders-list-card">
            {orders.map((o) => (
              <article key={o.id} className="account-order-row">
                <div className="account-order-top">
                  <b>{o.ref}</b>
                  <span className="account-order-status">{o.status}</span>
                </div>
                <div className="account-order-meta">
                  <span>
                    {o.itemsCount} item · {o.deliveryDate} ({o.deliveryType})
                  </span>
                  <strong>{formatRupiah(o.total)}</strong>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="orders-track-wrap">
          <TrackForm />
        </div>
      )}
    </main>
  );
}
