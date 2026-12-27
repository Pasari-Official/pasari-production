"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckSquare, ClipboardList, FileText, ShoppingBasket } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import type { BusinessDashboardSummary } from "@/lib/business/types";
import { getBusinessDashboardSummary, ROLE_LABELS } from "@/lib/data-access/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessDashboardPage() {
  const { activeBusiness, role, permissions } = useBusiness();
  const [summary, setSummary] = useState<BusinessDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeBusiness) return;
    let active = true;
    getBusinessDashboardSummary(activeBusiness.id)
      .then((data) => {
        if (active) setSummary(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeBusiness]);

  if (loading || !summary) {
    return <div className="loading-panel">Memuat ringkasan usaha…</div>;
  }

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">DASHBOARD · {ROLE_LABELS[role].toUpperCase()}</span>
          <h1>{summary.business.name}</h1>
          <p>
            PPN default {summary.business.vatRatePct}% · Ongkir default{" "}
            {formatRupiah(summary.business.defaultShippingFee)} · Batas persetujuan{" "}
            {formatRupiah(summary.business.approvalThreshold)}
          </p>
        </div>
        {permissions.canCreateOrder && (
          <Link href="/business/catalog" className="btn btn-primary">
            Buat Pesanan Baru <ArrowRight size={16} />
          </Link>
        )}
      </div>

      <div className="biz-kpi-grid">
        <article className="biz-kpi-card">
          <small>Belanja Bulan Ini</small>
          <strong>{formatRupiah(summary.monthlySpend)}</strong>
          <span>{summary.recentOrders.length} pesanan tercatat</span>
        </article>
        <article className="biz-kpi-card">
          <small>Menunggu Persetujuan</small>
          <strong>{summary.pendingApprovals.length}</strong>
          <span>Perlu tinjauan Approver/Owner</span>
        </article>
        <article className="biz-kpi-card">
          <small>Tagihan Jatuh Tempo</small>
          <strong>{summary.dueInvoices.length}</strong>
          <span>Status unpaid / in_review</span>
        </article>
        <article className="biz-kpi-card">
          <small>Cabang Aktif</small>
          <strong>{summary.branches.length}</strong>
          <span>{summary.members.length} anggota tim</span>
        </article>
      </div>

      <div className="biz-dash-grid">
        <section className="biz-panel">
          <div className="biz-panel-head">
            <h2>
              <ClipboardList size={18} /> Pesanan Terbaru
            </h2>
            <Link href="/business/orders">Lihat semua</Link>
          </div>
          {summary.recentOrders.length === 0 ? (
            <p className="biz-empty-note">Belum ada pesanan untuk usaha ini.</p>
          ) : (
            <div className="biz-list">
              {summary.recentOrders.map((o) => (
                <div key={o.id} className="biz-list-row">
                  <div>
                    <b>{o.ref}</b>
                    <small>
                      {o.branchName} · {o.deliveryDate} ({o.deliverySlot})
                    </small>
                  </div>
                  <div className="biz-list-right">
                    <strong>{formatRupiah(o.total)}</strong>
                    <span className={`biz-status is-${o.status}`}>{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="biz-panel">
          <div className="biz-panel-head">
            <h2>
              <ShoppingBasket size={18} /> Daftar Belanja Rutin
            </h2>
            <Link href="/business/lists">Kelola</Link>
          </div>
          <div className="biz-list">
            {summary.shoppingLists.map((l) => (
              <div key={l.id} className="biz-list-row">
                <div>
                  <b>{l.name}</b>
                  <small>{l.itemsCount} item bahan baku</small>
                </div>
                <span className="biz-pill">Pesan Ulang</span>
              </div>
            ))}
          </div>
        </section>

        {permissions.canApproveOrder && (
          <section className="biz-panel">
            <div className="biz-panel-head">
              <h2>
                <CheckSquare size={18} /> Antrean Persetujuan
              </h2>
              <Link href="/business/approvals">Tinjau</Link>
            </div>
            {summary.pendingApprovals.map((a) => (
              <div key={a.id} className="biz-list-row">
                <div>
                  <b>{a.orderRef}</b>
                  <small>{a.requestedBy}</small>
                </div>
                <strong>{formatRupiah(a.total)}</strong>
              </div>
            ))}
          </section>
        )}

        {permissions.canPayInvoice && (
          <section className="biz-panel">
            <div className="biz-panel-head">
              <h2>
                <FileText size={18} /> Tagihan &amp; Invoice
              </h2>
              <Link href="/business/invoices">Lihat invoice</Link>
            </div>
            {summary.dueInvoices.map((inv) => (
              <div key={inv.id} className="biz-list-row">
                <div>
                  <b>{inv.invoiceNumber}</b>
                  <small>Jatuh tempo {inv.dueDate}</small>
                </div>
                <strong>{formatRupiah(inv.total)}</strong>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
