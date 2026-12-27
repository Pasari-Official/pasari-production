"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MessageSquareMore, Plus } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import type { Quote } from "@/lib/business/types";
import { formatRupiah } from "@/lib/data";

const INITIAL_QUOTES: Quote[] = [
  {
    id: "qt-1",
    businessId: "biz-1",
    ref: "QT/PSR/2026/12/007",
    status: "offered",
    requestedBy: "Andi Wijaya",
    itemsCount: 6,
    estimatedTotal: 4_850_000,
    validUntil: "2026-12-31",
    revisions: [
      {
        id: "rev-1",
        quoteId: "qt-1",
        actor: "buyer",
        note: "Minta harga kontrak bulanan untuk ayam karkas & beras premium.",
        createdAt: "2026-12-26T08:00:00Z",
      },
      {
        id: "rev-2",
        quoteId: "qt-1",
        actor: "pasari",
        note: "Penawaran khusus diberikan dengan potongan 8%.",
        offeredTotal: 4_850_000,
        createdAt: "2026-12-26T14:00:00Z",
      },
    ],
    createdAt: "2026-12-26T08:00:00Z",
  },
];

export default function BusinessQuotesPage() {
  const { activeBusiness, permissions } = useBusiness();
  const [quotes, setQuotes] = useState<Quote[]>(INITIAL_QUOTES);
  const [note, setNote] = useState("");

  if (!permissions.canCreateOrder && !permissions.canApproveOrder) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Peran Anda tidak memiliki akses ke halaman penawaran.</p>
      </div>
    );
  }

  const list = quotes.filter((q) => q.businessId === activeBusiness?.id);

  const onCreateQuote = (e: FormEvent) => {
    e.preventDefault();
    if (!activeBusiness || note.trim().length < 5) return;
    const id = `qt-${Date.now()}`;
    setQuotes((prev) => [
      {
        id,
        businessId: activeBusiness.id,
        ref: `QT/PSR/2026/12/${String(Date.now()).slice(-3)}`,
        status: "requested",
        requestedBy: activeBusiness.picName,
        itemsCount: 1,
        estimatedTotal: 0,
        validUntil: "2027-01-05",
        revisions: [
          {
            id: `rev-${Date.now()}`,
            quoteId: id,
            actor: "buyer",
            note: note.trim(),
            createdAt: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setNote("");
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">NEGOSIASI HARGA</span>
          <h1>Penawaran (RFQ)</h1>
        </div>
      </div>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <h2>Minta Penawaran Baru</h2>
        <form onSubmit={onCreateQuote} style={{ display: "flex", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Butuh 100 kg dada ayam per minggu, minta harga kontrak..."
            style={{ flex: "1 1 280px", padding: "10px 12px", borderRadius: 10, border: "1px solid #d5e0d3" }}
          />
          <button type="submit" className="btn btn-primary">
            <Plus size={15} /> Ajukan Penawaran
          </button>
        </form>
      </section>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <MessageSquareMore size={18} /> Daftar Penawaran ({list.length})
          </h2>
        </div>
        <div className="biz-list">
          {list.map((q) => (
            <Link key={q.id} href={`/business/quotes/${q.id}`} className="biz-list-row">
              <div>
                <b>{q.ref}</b>
                <small>
                  Berlaku s.d. {q.validUntil} · {q.revisions.length} catatan negosiasi
                </small>
              </div>
              <div className="biz-list-right">
                <strong>{q.estimatedTotal > 0 ? formatRupiah(q.estimatedTotal) : "Menunggu harga"}</strong>
                <span className="biz-status">{q.status}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
