"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, ShoppingBasket, Upload, Zap } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import type { BusinessProduct } from "@/lib/business/types";
import { listBusinessProducts, resolveBusinessUnitPrice } from "@/lib/data-access/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessQuickOrderPage() {
  const router = useRouter();
  const { activeBusiness, permissions, addToCart } = useBusiness();
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [qtys, setQtys] = useState<Record<number, number>>({});
  const [csvText, setCsvText] = useState("");
  const [csvNote, setCsvNote] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeBusiness) return;
    let active = true;
    listBusinessProducts(activeBusiness.id)
      .then((list) => {
        if (active) setProducts(list.slice(0, 18));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeBusiness]);

  if (!permissions.canCreateOrder) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Peran Anda tidak memiliki izin membuat pesanan.</p>
      </div>
    );
  }

  const handleImportCsv = () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    let matched = 0;
    const nextQtys = { ...qtys };
    for (const line of lines) {
      const [rawSku, rawQty] = line.split(/[;,]/).map((s) => s.trim());
      const prod = products.find((p) => p.sku.toLowerCase() === rawSku?.toLowerCase());
      const qty = Number(rawQty);
      if (prod && Number.isFinite(qty) && qty >= prod.moq) {
        nextQtys[prod.id] = qty;
        matched += 1;
      }
    }
    setQtys(nextQtys);
    setCsvNote(
      matched > 0
        ? `${matched} SKU berhasil dimuat ke tabel.`
        : "Tidak ada SKU yang cocok. Gunakan format: PAS-0013,10",
    );
  };

  const handleAddSelected = () => {
    let addedCount = 0;
    for (const p of products) {
      const q = qtys[p.id] ?? 0;
      if (q >= p.moq) {
        addToCart(p, q);
        addedCount += 1;
      }
    }
    if (addedCount > 0) {
      router.push("/business/cart");
    }
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">QUICK ORDER</span>
          <h1>Input Qty Cepat &amp; Impor CSV</h1>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleAddSelected}>
          <ShoppingBasket size={16} /> Masukkan ke Keranjang
        </button>
      </div>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <FileSpreadsheet size={18} /> Impor CSV (SKU, qty)
          </h2>
        </div>
        <textarea
          rows={3}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={"PAS-0013,20\nPAS-0007,10"}
          style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid #d5e0d3" }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
          <button type="button" className="btn btn-quiet" onClick={handleImportCsv}>
            <Upload size={15} /> Terapkan CSV
          </button>
          {csvNote && <small style={{ color: "var(--green)", fontWeight: 600 }}>{csvNote}</small>}
        </div>
      </section>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <Zap size={18} /> Tabel Input Cepat
          </h2>
        </div>
        {loading ? (
          <div className="loading-panel">Memuat daftar SKU…</div>
        ) : (
          <div className="biz-list">
            {products.map((p) => {
              const q = qtys[p.id] ?? 0;
              const unitPrice = resolveBusinessUnitPrice(p, Math.max(q, p.moq));
              return (
                <div key={p.id} className="biz-list-row">
                  <div>
                    <b>{p.name}</b>
                    <small>
                      {p.sku} · {formatRupiah(unitPrice)} / {p.unit} (MOQ {p.moq})
                    </small>
                  </div>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={q || ""}
                    onChange={(e) =>
                      setQtys((prev) => ({ ...prev, [p.id]: Number(e.target.value) || 0 }))
                    }
                    style={{ width: 78, padding: "6px 8px", borderRadius: 8, border: "1px solid #d5e0d3" }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
