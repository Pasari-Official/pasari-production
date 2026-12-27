"use client";

import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { formatRupiah } from "@/lib/data";

export default function BusinessOrdersPage() {
  const { orders } = useBusiness();

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">PESANAN B2B</span>
          <h1>Riwayat &amp; Status Pesanan</h1>
        </div>
        <Link href="/business/catalog" className="btn btn-primary">
          Buat Pesanan
        </Link>
      </div>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <ClipboardList size={18} /> Daftar Pesanan ({orders.length})
          </h2>
        </div>
        {orders.length === 0 ? (
          <p className="biz-empty-note">Belum ada pesanan untuk usaha ini.</p>
        ) : (
          <div className="biz-list">
            {orders.map((o) => (
              <Link key={o.id} href={`/business/orders/${o.id}`} className="biz-list-row">
                <div>
                  <b>{o.ref}</b>
                  <small>
                    {o.branchName} · {o.deliveryDate} ({o.deliverySlot}) · {o.items.length} item
                  </small>
                </div>
                <div className="biz-list-right">
                  <strong>{formatRupiah(o.total)}</strong>
                  <span className={`biz-status is-${o.status}`}>{o.status}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
