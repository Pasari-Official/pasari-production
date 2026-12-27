"use client";

import { BarChart3 } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { formatRupiah } from "@/lib/data";

export default function BusinessAnalyticsPage() {
  const { role, orders } = useBusiness();

  if (role !== "owner" && role !== "finance") {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Hanya Owner atau Finance yang dapat melihat analitik belanja.</p>
      </div>
    );
  }

  const totalSpend = orders.reduce((s, o) => s + o.total, 0);
  const byBranch = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.branchName] = (acc[o.branchName] ?? 0) + o.total;
    return acc;
  }, {});

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">ANALITIK BELANJA</span>
          <h1>Ringkasan Pengeluaran Usaha</h1>
        </div>
      </div>

      <div className="biz-kpi-grid" style={{ marginTop: 16 }}>
        <article className="biz-kpi-card">
          <small>Total Belanja Tercatat</small>
          <strong>{formatRupiah(totalSpend)}</strong>
          <span>{orders.length} pesanan</span>
        </article>
        <article className="biz-kpi-card">
          <small>Rata-rata per Pesanan</small>
          <strong>{formatRupiah(orders.length ? Math.round(totalSpend / orders.length) : 0)}</strong>
          <span>Termasuk PPN &amp; ongkir</span>
        </article>
      </div>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <BarChart3 size={18} /> Pengeluaran per Cabang
          </h2>
        </div>
        <div className="biz-list">
          {Object.entries(byBranch).map(([branch, amount]) => (
            <div key={branch} className="biz-list-row">
              <b>{branch}</b>
              <strong>{formatRupiah(amount)}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
