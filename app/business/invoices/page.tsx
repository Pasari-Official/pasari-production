"use client";

import Link from "next/link";
import { FileText, ShieldAlert } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { MOCK_CREDIT_LIMITS, MOCK_INVOICES } from "@/lib/mock-data/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessInvoicesPage() {
  const { activeBusiness, permissions } = useBusiness();

  if (!permissions.canPayInvoice || !activeBusiness) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Hanya Owner atau Finance yang dapat melihat dan membayar invoice.</p>
      </div>
    );
  }

  const invoices = MOCK_INVOICES.filter((i) => i.businessId === activeBusiness.id);
  const credit = MOCK_CREDIT_LIMITS.find((c) => c.businessId === activeBusiness.id);

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">KEUANGAN &amp; TAGIHAN</span>
          <h1>Daftar Invoice</h1>
        </div>
      </div>

      {credit && (
        <div className="biz-panel" style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 12 }}>
          <ShieldAlert size={18} style={{ color: "var(--green)", flexShrink: 0 }} />
          <div style={{ fontSize: 13 }}>
            <b>Fasilitas Tempo (7/14 hari):</b>{" "}
            {credit.enabled
              ? `Aktif · Limit ${formatRupiah(credit.limitAmount)} (Terpakai ${formatRupiah(credit.usedAmount)})`
              : "Nonaktif (default). Hubungi Admin PASARI untuk pengajuan limit kredit."}
          </div>
        </div>
      )}

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <FileText size={18} /> Tagihan ({invoices.length})
          </h2>
        </div>
        {invoices.length === 0 ? (
          <p className="biz-empty-note">Belum ada tagihan untuk usaha ini.</p>
        ) : (
          <div className="biz-list">
            {invoices.map((inv) => (
              <Link key={inv.id} href={`/business/invoices/${inv.id}`} className="biz-list-row">
                <div>
                  <b>{inv.invoiceNumber}</b>
                  <small>
                    Pesanan {inv.orderRef} · Jatuh tempo {inv.dueDate}
                  </small>
                </div>
                <div className="biz-list-right">
                  <strong>{formatRupiah(inv.total)}</strong>
                  <span className="biz-status">{inv.status}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
