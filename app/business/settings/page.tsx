"use client";

import { useState, type FormEvent } from "react";
import { Building2, MapPin, Settings, Users } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { MOCK_BRANCHES, MOCK_MEMBERS } from "@/lib/mock-data/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessSettingsPage() {
  const { activeBusiness, permissions } = useBusiness();
  const [vatRate, setVatRate] = useState(String(activeBusiness?.vatRatePct ?? 11));
  const [shippingFee, setShippingFee] = useState(String(activeBusiness?.defaultShippingFee ?? 25000));
  const [threshold, setThreshold] = useState(String(activeBusiness?.approvalThreshold ?? 2500000));
  const [savedMsg, setSavedMsg] = useState("");

  if (!permissions.canManageSettings || !activeBusiness) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Hanya Owner yang dapat mengelola pengaturan usaha, cabang, dan anggota.</p>
      </div>
    );
  }

  const branches = MOCK_BRANCHES.filter((b) => b.businessId === activeBusiness.id);
  const members = MOCK_MEMBERS.filter((m) => m.businessId === activeBusiness.id);

  const onSave = (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg("Pengaturan PPN, ongkir, dan batas persetujuan disimpan.");
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">PENGATURAN USAHA</span>
          <h1>{activeBusiness.name}</h1>
        </div>
      </div>

      <div className="biz-dash-grid" style={{ marginTop: 16 }}>
        <section className="biz-panel">
          <div className="biz-panel-head">
            <h2>
              <Settings size={18} /> PPN, Ongkir &amp; Batas Persetujuan
            </h2>
          </div>
          <form onSubmit={onSave} className="account-profile-form">
            <label>
              <span>PPN Default (%)</span>
              <input type="number" min={0} max={20} value={vatRate} onChange={(e) => setVatRate(e.target.value)} />
            </label>
            <label>
              <span>Ongkir Default (Rp)</span>
              <input type="number" min={0} value={shippingFee} onChange={(e) => setShippingFee(e.target.value)} />
            </label>
            <label>
              <span>Batas Persetujuan Pesanan (Rp)</span>
              <input type="number" min={0} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
              <small style={{ color: "#627064" }}>
                Saat ini: {formatRupiah(Number(threshold) || 0)}
              </small>
            </label>
            {savedMsg && <p className="portal-alert is-success">{savedMsg}</p>}
            <button type="submit" className="btn btn-primary">
              Simpan Pengaturan
            </button>
          </form>
        </section>

        <section className="biz-panel">
          <div className="biz-panel-head">
            <h2>
              <MapPin size={18} /> Cabang Usaha ({branches.length})
            </h2>
          </div>
          <div className="biz-list">
            {branches.map((b) => (
              <div key={b.id} className="biz-list-row">
                <div>
                  <b>{b.name}</b>
                  <small>{b.address}</small>
                </div>
                {b.isDefault && <span className="biz-pill">Utama</span>}
              </div>
            ))}
          </div>

          <div className="biz-panel-head" style={{ marginTop: 20 }}>
            <h2>
              <Users size={18} /> Anggota Tim ({members.length})
            </h2>
          </div>
          <div className="biz-list">
            {members.map((m) => (
              <div key={m.id} className="biz-list-row">
                <div>
                  <b>{m.name}</b>
                  <small>{m.email}</small>
                </div>
                <span className="biz-pill">
                  <Building2 size={11} style={{ marginRight: 4 }} />
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
