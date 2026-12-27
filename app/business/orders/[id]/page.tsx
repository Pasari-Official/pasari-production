"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { formatRupiah } from "@/lib/data";

export default function BusinessOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { orders } = useBusiness();
  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="biz-panel">
        <h2>Pesanan tidak ditemukan</h2>
        <Link href="/business/orders" className="btn btn-primary" style={{ marginTop: 12 }}>
          Kembali ke Daftar Pesanan
        </Link>
      </div>
    );
  }

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <Link href="/business/orders" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: "var(--green)" }}>
            <ArrowLeft size={14} /> Kembali ke Pesanan
          </Link>
          <h1 style={{ marginTop: 8 }}>{order.ref}</h1>
          <p>
            {order.branchName} · Status: <b>{order.status}</b>
          </p>
        </div>
      </div>

      <div className="biz-dash-grid" style={{ marginTop: 16 }}>
        <section className="biz-panel">
          <h2>Item Pesanan ({order.items.length})</h2>
          <div className="biz-list" style={{ marginTop: 12 }}>
            {order.items.map((item) => (
              <div key={item.id} className="biz-list-row">
                <div>
                  <b>{item.productName}</b>
                  <small>
                    {item.qty} × {formatRupiah(item.unitPrice)} / {item.unit}
                  </small>
                </div>
                <strong>{formatRupiah(item.lineTotal)}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="biz-panel">
          <h2>Ringkasan Tagihan</h2>
          <div className="biz-list" style={{ marginTop: 12 }}>
            <div className="biz-list-row">
              <span>Subtotal</span>
              <b>{formatRupiah(order.subtotal)}</b>
            </div>
            <div className="biz-list-row">
              <span>PPN</span>
              <b>{formatRupiah(order.vatAmount)}</b>
            </div>
            <div className="biz-list-row">
              <span>Ongkir</span>
              <b>{formatRupiah(order.shippingFee)}</b>
            </div>
            <div className="biz-list-row">
              <b>Total</b>
              <strong>{formatRupiah(order.total)}</strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
