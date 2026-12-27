"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, ListChecks, RotateCcw } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { SelectDropdown } from "@/components/SelectDropdown";
import { listBusinessProducts } from "@/lib/data-access/business";
import { MOCK_SHOPPING_LISTS } from "@/lib/mock-data/business";

export default function BusinessListsPage() {
  const router = useRouter();
  const { activeBusiness, permissions, addToCart } = useBusiness();
  const [frequency, setFrequency] = useState("weekly");
  const [draftNotice, setDraftNotice] = useState("");

  if (!permissions.canCreateOrder) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Peran Anda tidak memiliki izin mengelola daftar rutin.</p>
      </div>
    );
  }

  const lists = MOCK_SHOPPING_LISTS.filter((l) => l.businessId === activeBusiness?.id);

  const handleReorder = async (listName: string) => {
    if (!activeBusiness) return;
    const products = await listBusinessProducts(activeBusiness.id);
    for (const p of products.slice(0, 3)) {
      addToCart(p, p.moq);
    }
    setDraftNotice(`Daftar "${listName}" dimasukkan ke keranjang.`);
    router.push("/business/cart");
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">RETENSI &amp; JADWAL</span>
          <h1>Daftar Belanja Rutin</h1>
          <p>Pesan ulang maksimal 3 ketukan. Jadwal otomatis membuat draft &amp; pengingat.</p>
        </div>
      </div>

      {draftNotice && <p className="portal-alert is-success">{draftNotice}</p>}

      <div className="biz-dash-grid" style={{ marginTop: 16 }}>
        <section className="biz-panel">
          <div className="biz-panel-head">
            <h2>
              <ListChecks size={18} /> Daftar Tersimpan ({lists.length})
            </h2>
          </div>
          <div className="biz-list">
            {lists.map((l) => (
              <div key={l.id} className="biz-list-row">
                <div>
                  <b>{l.name}</b>
                  <small>
                    {l.itemsCount} item · Terakhir pesan {l.lastOrderedAt ?? "-"}
                  </small>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: "8px 12px" }}
                  onClick={() => handleReorder(l.name)}
                >
                  <RotateCcw size={14} /> Pesan Ulang
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="biz-panel">
          <div className="biz-panel-head">
            <h2>
              <CalendarClock size={18} /> Jadwal Draft Otomatis
            </h2>
          </div>
          <div className="account-profile-form">
            <label>
              <span>Frekuensi Pengingat</span>
              <SelectDropdown
                ariaLabel="Frekuensi Pengingat"
                value={frequency}
                onChange={setFrequency}
                options={[
                  { value: "weekly", label: "Mingguan (Setiap Senin)" },
                  { value: "biweekly", label: "2 Minggu Sekali" },
                  { value: "monthly", label: "Bulanan" },
                ]}
              />
            </label>
            <p className="biz-empty-note">
              Sistem hanya membuat <b>draft pesanan</b> dan mengirim pengingat (tidak langsung
              memesan tanpa konfirmasi Anda).
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setDraftNotice("Jadwal draft otomatis berhasil disimpan.")}
            >
              Simpan Jadwal Draft
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
