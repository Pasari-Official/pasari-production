"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Headset,
  LogOut,
  MapPin,
  ShoppingBasket,
  UserRound,
} from "lucide-react";
import type { CustomerSession } from "@/lib/insforge/server";
import { formatRupiah } from "@/lib/data";
import { customerSignOut } from "@/app/portal/actions";
import { updateCustomerProfile, type AccountUpdateState } from "./actions";

export interface CustomerOrderSummary {
  id: string;
  ref: string;
  status: string;
  total: number;
  paymentMethod: string;
  deliveryType: string;
  deliveryDate: string;
  createdAt: string;
  itemsCount: number;
}

export function AccountPortalClient({
  customer,
  orders,
}: {
  customer: CustomerSession;
  orders: CustomerOrderSummary[];
}) {
  const [state, action, pending] = useActionState<AccountUpdateState, FormData>(
    updateCustomerProfile,
    null,
  );

  return (
    <main id="main-content" className="container page-wrap account-portal-page">
      <div className="breadcrumb">
        <Link href="/">Beranda</Link> / Akun Saya
      </div>

      <div className="account-portal-head">
        <div className="account-portal-identity">
          <span className="account-portal-avatar" aria-hidden="true">
            {customer.fullName.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <span className="eyebrow">PORTAL PELANGGAN PASARI</span>
            <h1>Halo, {customer.fullName}</h1>
            <p>{customer.email}</p>
          </div>
        </div>
        <form action={customerSignOut}>
          <button type="submit" className="btn-secondary account-signout-btn">
            <LogOut size={16} />
            <span>Keluar</span>
          </button>
        </form>
      </div>

      <div className="account-portal-grid">
        <section className="account-panel">
          <div className="account-panel-head">
            <UserRound size={18} />
            <h2>Profil &amp; Alamat Tersimpan</h2>
          </div>

          <form action={action} className="account-profile-form">
            <label>
              <span>Nama lengkap</span>
              <input type="text" name="fullName" defaultValue={customer.fullName} required />
            </label>
            <label>
              <span>Nomor WhatsApp</span>
              <input
                type="tel"
                name="phone"
                defaultValue={customer.phone ?? ""}
                placeholder="08123456789"
              />
            </label>
            <div className="account-form-row">
              <label>
                <span>Kota / Kabupaten</span>
                <input
                  type="text"
                  name="city"
                  defaultValue={customer.defaultCity ?? ""}
                  placeholder="Jakarta Selatan"
                />
              </label>
              <label>
                <span>Kode pos</span>
                <input
                  type="text"
                  name="postalCode"
                  defaultValue={customer.defaultPostalCode ?? ""}
                  placeholder="12345"
                  maxLength={5}
                />
              </label>
            </div>
            <label>
              <span>Alamat lengkap pengiriman</span>
              <textarea
                name="address"
                rows={3}
                defaultValue={customer.defaultAddress ?? ""}
                placeholder="Nama jalan, nomor rumah, RT/RW, patokan"
              />
            </label>

            {state?.error && (
              <p className="portal-alert is-error" role="alert">
                {state.error}
              </p>
            )}
            {state?.success && (
              <p className="portal-alert is-success" role="status">
                <CheckCircle2 size={15} /> {state.success}
              </p>
            )}

            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? "Menyimpan…" : "Simpan profil"}
            </button>
          </form>
        </section>

        <section className="account-panel">
          <div className="account-panel-head">
            <ClipboardList size={18} />
            <h2>Riwayat Pesanan Saya</h2>
          </div>

          {orders.length === 0 ? (
            <div className="account-empty-orders">
              <p>Anda belum memiliki pesanan di akun ini.</p>
              <Link href="/belanja" className="btn btn-primary">
                Mulai belanja
              </Link>
            </div>
          ) : (
            <div className="account-orders-list">
              {orders.map((o) => (
                <article key={o.id} className="account-order-row">
                  <div className="account-order-top">
                    <b>{o.ref}</b>
                    <span className="account-order-status">{o.status}</span>
                  </div>
                  <div className="account-order-meta">
                    <span>
                      {o.itemsCount} item · {o.deliveryDate} ({o.deliveryType})
                    </span>
                    <strong>{formatRupiah(o.total)}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="account-quick-links">
            <Link href="/business" className="account-business-switch">
              <Building2 size={16} />
              <span>Beralih ke Mode Bisnis (PASARI Business)</span>
              <ArrowLeftRight size={14} style={{ marginLeft: "auto" }} />
            </Link>
            <Link href="/keranjang">
              <ShoppingBasket size={16} />
              <span>Keranjang belanja</span>
            </Link>
            <Link href="/pesanan">
              <MapPin size={16} />
              <span>Lacak dengan kode pesanan</span>
            </Link>
            <Link href="/bantuan">
              <Headset size={16} />
              <span>Pusat bantuan</span>
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
