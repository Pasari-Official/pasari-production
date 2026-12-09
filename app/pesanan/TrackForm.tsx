"use client";
import { useState, type FormEvent } from "react";
import { formatRupiah } from "@/lib/data";

type Item = { product_name: string; unit: string; unit_price: number; qty: number; line_total: number };
type Order = { ref: string; status: string; created_at: string; reserved_until: string | null; delivery_type: string; delivery_date: string; delivery_slot: string; payment_method: string; subtotal: number; shipping_fee: number; total: number; store_order_items: Item[] };
const PAYMENT: Record<string, string> = { transfer: "Transfer bank", qris: "QRIS", ewallet: "E-wallet", cod: "Bayar di tempat (COD)" };

export function TrackForm() {
  const [ref, setRef] = useState(""); const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<Order | null>(null); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return; setBusy(true); setError(""); setOrder(null);
    try {
      const res = await fetch("/api/orders/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref, phone }) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.order) setError(data?.error || "Pelacakan belum dapat diproses."); else setOrder(data.order);
    } catch { setError("Koneksi bermasalah. Coba lagi."); } finally { setBusy(false); }
  };
  return (
    <section className="panel" style={{ maxWidth: 640, margin: "0 auto" }}>
      <form onSubmit={submit} className="form-grid" noValidate>
        <label>Nomor pesanan<input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="PSR-2026-1208-001" autoComplete="off" required /></label>
        <label>Nomor WhatsApp saat checkout<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="081234567890" inputMode="tel" required /></label>
        <button className="btn btn-primary" type="submit" disabled={busy || !ref.trim() || !phone.trim()}>{busy ? "Mencari…" : "Lacak pesanan"}</button>
      </form>
      {error && <div className="form-errors" role="alert">{error}</div>}
      {order && (
        <div className="confirmation-items" aria-live="polite">
          <h3>{order.ref} · {order.status}</h3>
          {order.status === "Menunggu pembayaran" && order.reserved_until && <p>Bayar sebelum {new Date(order.reserved_until).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })} WIB, atau pesanan dibatalkan otomatis.</p>}
          <p>{order.delivery_type === "same-day" ? "Same-day" : "Terjadwal"} · {order.delivery_date} · {order.delivery_slot} · {PAYMENT[order.payment_method] ?? order.payment_method}</p>
          {order.store_order_items.map((i, n) => <div className="checkout-line" key={n}><span>{i.product_name} · {i.qty} × {i.unit} ({formatRupiah(i.unit_price)})</span><b>{formatRupiah(i.line_total)}</b></div>)}
          <div className="checkout-line"><span>Ongkir</span><b>{formatRupiah(order.shipping_fee)}</b></div>
          <div className="summary-total"><b>Total</b><strong>{formatRupiah(order.total)}</strong></div>
        </div>
      )}
    </section>
  );
}
