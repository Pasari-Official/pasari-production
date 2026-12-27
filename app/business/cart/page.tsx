"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Trash2 } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { SelectDropdown } from "@/components/SelectDropdown";
import { DatePicker } from "@/components/DatePicker";
import type { Order } from "@/lib/business/types";
import { resolveBusinessUnitPrice } from "@/lib/data-access/business";
import { MOCK_BRANCHES } from "@/lib/mock-data/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessCartPage() {
  const router = useRouter();
  const { activeBusiness, cart, updateCartQty, removeFromCart, submitCartOrder } = useBusiness();
  const branches = MOCK_BRANCHES.filter((b) => b.businessId === activeBusiness?.id);
  const [branchId, setBranchId] = useState(branches[0]?.id ?? "br-1");
  const [deliveryDate, setDeliveryDate] = useState("2026-12-28");
  const [deliverySlot, setDeliverySlot] = useState("06.00–08.00");
  const [paymentMethod, setPaymentMethod] = useState<Order["paymentMethod"]>("transfer");

  if (!activeBusiness) return <div className="loading-panel">Memuat keranjang B2B…</div>;

  const subtotal = cart.reduce(
    (sum, item) => sum + resolveBusinessUnitPrice(item.product, item.qty) * item.qty,
    0,
  );
  const vatAmount = Math.round((subtotal * activeBusiness.vatRatePct) / 100);
  const shippingFee = cart.length > 0 ? activeBusiness.defaultShippingFee : 0;
  const total = subtotal + vatAmount + shippingFee;
  const needsApproval = total > activeBusiness.approvalThreshold;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const order = submitCartOrder({ branchId, deliveryDate, deliverySlot, paymentMethod });
    if (order) {
      router.push(`/business/orders/${order.id}`);
    }
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">KERANJANG B2B</span>
          <h1>Checkout Pesanan Usaha</h1>
        </div>
        <Link href="/business/catalog" className="btn btn-quiet">
          Tambah Produk
        </Link>
      </div>

      {cart.length === 0 ? (
        <div className="biz-panel" style={{ marginTop: 16 }}>
          <p className="biz-empty-note">Keranjang B2B masih kosong. Pilih produk dari katalog grosir.</p>
          <Link href="/business/catalog" className="btn btn-primary" style={{ marginTop: 12 }}>
            Buka Katalog Grosir
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="biz-dash-grid" style={{ marginTop: 16 }}>
          <section className="biz-panel">
            <h2>Daftar Item ({cart.length})</h2>
            <div className="biz-list" style={{ marginTop: 12 }}>
              {cart.map((item) => {
                const unitPrice = resolveBusinessUnitPrice(item.product, item.qty);
                return (
                  <div key={item.product.id} className="biz-list-row">
                    <div>
                      <b>{item.product.name}</b>
                      <small>
                        {formatRupiah(unitPrice)} / {item.product.unit} (MOQ {item.product.moq})
                      </small>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <input
                        type="number"
                        min={item.product.moq}
                        value={item.qty}
                        onChange={(e) => updateCartQty(item.product.id, Number(e.target.value))}
                        style={{ width: 68, padding: "6px 8px", borderRadius: 8, border: "1px solid #d5e0d3" }}
                      />
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product.id)}
                        aria-label={`Hapus ${item.product.name}`}
                        style={{ border: 0, background: "transparent", color: "#b91c1c" }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="biz-panel">
            <h2>Pengiriman &amp; Ringkasan</h2>
            <div className="account-profile-form" style={{ marginTop: 12 }}>
              <label>
                <span>Cabang Tujuan</span>
                <SelectDropdown
                  ariaLabel="Cabang Tujuan"
                  value={branchId}
                  onChange={setBranchId}
                  options={branches.map((b) => ({ value: b.id, label: b.name }))}
                />
              </label>
              <div className="account-form-row">
                <label>
                  <span>Tanggal Kirim</span>
                  <DatePicker
                    ariaLabel="Tanggal Kirim"
                    value={deliveryDate}
                    onChange={setDeliveryDate}
                  />
                </label>
                <label>
                  <span>Slot Waktu</span>
                  <SelectDropdown
                    ariaLabel="Slot Waktu"
                    value={deliverySlot}
                    onChange={setDeliverySlot}
                    options={[
                      { value: "06.00–08.00", label: "06.00–08.00" },
                      { value: "08.00–10.00", label: "08.00–10.00" },
                      { value: "14.00–16.00", label: "14.00–16.00" },
                    ]}
                  />
                </label>
              </div>
              <label>
                <span>Metode Pembayaran</span>
                <SelectDropdown
                  ariaLabel="Metode Pembayaran"
                  value={paymentMethod}
                  onChange={(v) => setPaymentMethod(v as Order["paymentMethod"])}
                  options={[
                    { value: "transfer", label: "Transfer Bank / VA" },
                    { value: "qris", label: "QRIS" },
                    ...(activeBusiness.tempoEnabled
                      ? [
                          { value: "tempo_7", label: "Tempo 7 Hari" },
                          { value: "tempo_14", label: "Tempo 14 Hari" },
                        ]
                      : []),
                  ]}
                />
              </label>

              <div className="biz-list" style={{ marginTop: 6 }}>
                <div className="biz-list-row">
                  <span>Subtotal</span>
                  <b>{formatRupiah(subtotal)}</b>
                </div>
                <div className="biz-list-row">
                  <span>PPN ({activeBusiness.vatRatePct}%)</span>
                  <b>{formatRupiah(vatAmount)}</b>
                </div>
                <div className="biz-list-row">
                  <span>Ongkir</span>
                  <b>{formatRupiah(shippingFee)}</b>
                </div>
                <div className="biz-list-row">
                  <b>Total Tagihan</b>
                  <strong>{formatRupiah(total)}</strong>
                </div>
              </div>

              {needsApproval && (
                <p className="portal-alert is-error">
                  Total melebihi batas persetujuan ({formatRupiah(activeBusiness.approvalThreshold)}). Pesanan akan masuk antrean <b>pending_approval</b>.
                </p>
              )}

              <button type="submit" className="btn btn-primary">
                Kirim Pesanan <ArrowRight size={16} />
              </button>
            </div>
          </section>
        </form>
      )}
    </div>
  );
}
