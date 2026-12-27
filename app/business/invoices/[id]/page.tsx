"use client";

import { useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Printer, Upload } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { MOCK_INVOICES } from "@/lib/mock-data/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessInvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { permissions } = useBusiness();
  const inv = MOCK_INVOICES.find((i) => i.id === id);
  const [status, setStatus] = useState(inv?.status ?? "unpaid");
  const [proofName, setProofName] = useState("");
  const [msg, setMsg] = useState("");

  if (!permissions.canPayInvoice) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Hanya Owner atau Finance yang dapat mengakses detail invoice.</p>
      </div>
    );
  }

  if (!inv) {
    return (
      <div className="biz-panel">
        <h2>Invoice tidak ditemukan</h2>
        <Link href="/business/invoices" className="btn btn-primary" style={{ marginTop: 12 }}>
          Kembali ke Daftar Invoice
        </Link>
      </div>
    );
  }

  const onUploadProof = (e: FormEvent) => {
    e.preventDefault();
    setStatus("in_review");
    setMsg("Bukti pembayaran berhasil diunggah dan sedang ditinjau oleh tim Finance PASARI.");
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <Link href="/business/invoices" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: "var(--green)" }}>
            <ArrowLeft size={14} /> Kembali ke Invoice
          </Link>
          <h1 style={{ marginTop: 8 }}>{inv.invoiceNumber}</h1>
          <p>
            Status: <b>{status}</b> · Jatuh tempo: {inv.dueDate}
          </p>
        </div>
        <button type="button" className="btn btn-quiet" onClick={() => window.print()}>
          <Printer size={15} /> Cetak / Unduh PDF
        </button>
      </div>

      <div className="biz-dash-grid" style={{ marginTop: 16 }}>
        <section className="biz-panel">
          <h2>Rincian Tagihan</h2>
          <div className="biz-list" style={{ marginTop: 12 }}>
            <div className="biz-list-row">
              <span>Subtotal</span>
              <b>{formatRupiah(inv.subtotal)}</b>
            </div>
            <div className="biz-list-row">
              <span>PPN (11%)</span>
              <b>{formatRupiah(inv.vatAmount)}</b>
            </div>
            <div className="biz-list-row">
              <span>Ongkir</span>
              <b>{formatRupiah(inv.shippingFee)}</b>
            </div>
            <div className="biz-list-row">
              <b>Total Tagihan</b>
              <strong>{formatRupiah(inv.total)}</strong>
            </div>
          </div>
        </section>

        <section className="biz-panel">
          <h2>Unggah Bukti Pembayaran</h2>
          <form onSubmit={onUploadProof} className="account-profile-form" style={{ marginTop: 12 }}>
            <label>
              <span>Nama File / Referensi Transfer</span>
              <input
                type="text"
                value={proofName}
                onChange={(e) => setProofName(e.target.value)}
                placeholder="Contoh: bukti-transfer-bca-2078500.jpg"
                required
              />
            </label>
            {msg && <p className="portal-alert is-success">{msg}</p>}
            <button type="submit" className="btn btn-primary" disabled={status === "paid"}>
              <Upload size={15} /> Kirim Bukti Bayar
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
