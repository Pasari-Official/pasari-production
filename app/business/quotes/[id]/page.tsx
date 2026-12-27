"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, X } from "lucide-react";
import type { QuoteStatus } from "@/lib/business/types";
import { formatRupiah } from "@/lib/data";

export default function BusinessQuoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [status, setStatus] = useState<QuoteStatus>("offered");
  const [revisionNote, setRevisionNote] = useState("");
  const [notes, setNotes] = useState<string[]>([
    "Penawaran khusus diberikan dengan potongan 8% (Total Rp4.850.000).",
  ]);

  const sendRevision = () => {
    if (!revisionNote.trim()) return;
    setNotes((prev) => [...prev, `Revisi Pembeli: ${revisionNote.trim()}`]);
    setRevisionNote("");
    setStatus("revision");
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <Link href="/business/quotes" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: "var(--green)" }}>
            <ArrowLeft size={14} /> Kembali ke Penawaran
          </Link>
          <h1 style={{ marginTop: 8 }}>Detail Penawaran ({id})</h1>
          <p>
            Status: <b>{status}</b> · Estimasi Total: <b>{formatRupiah(4_850_000)}</b>
          </p>
        </div>
        {status === "offered" && (
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={() => setStatus("accepted")}>
              <Check size={15} /> Terima Penawaran
            </button>
            <button type="button" className="btn btn-quiet" style={{ color: "#b91c1c" }} onClick={() => setStatus("rejected")}>
              <X size={15} /> Tolak
            </button>
          </div>
        )}
      </div>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <h2>Riwayat Negosiasi</h2>
        <div className="biz-list" style={{ marginTop: 12 }}>
          {notes.map((n, idx) => (
            <div key={idx} className="biz-list-row">
              <span>{n}</span>
            </div>
          ))}
        </div>

        {(status === "offered" || status === "revision") && (
          <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
            <input
              type="text"
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="Ajukan revisi harga atau kuantitas..."
              style={{ flex: "1 1 240px", padding: "10px 12px", borderRadius: 10, border: "1px solid #d5e0d3" }}
            />
            <button type="button" className="btn btn-quiet" onClick={sendRevision}>
              Kirim Revisi
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
