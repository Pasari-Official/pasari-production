"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, ShoppingBasket } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import type { BusinessProduct } from "@/lib/business/types";
import { listBusinessProducts, resolveBusinessUnitPrice } from "@/lib/data-access/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessCatalogPage() {
  const { activeBusiness, permissions, cart, addToCart } = useBusiness();
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("Semua");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeBusiness) return;
    let active = true;
    listBusinessProducts(activeBusiness.id)
      .then((list) => {
        if (active) setProducts(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeBusiness]);

  const categories = useMemo(
    () => ["Semua", ...Array.from(new Set(products.map((p) => p.category)))],
    [products],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = cat === "Semua" || p.category === cat;
      const qOk = !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [products, query, cat]);

  if (!permissions.canCreateOrder) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Peran Anda saat ini tidak memiliki izin membuat pesanan.</p>
      </div>
    );
  }

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">KATALOG GROSIR B2B</span>
          <h1>Harga Bertingkat &amp; Kontrak</h1>
        </div>
        <Link href="/business/cart" className="btn btn-primary">
          <ShoppingBasket size={16} /> Keranjang B2B ({cart.length})
        </Link>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
        <div className="portal-input-box" style={{ flex: "1 1 240px", background: "#fff" }}>
          <Search size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari SKU atau nama produk..."
          />
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={cat === c ? "btn btn-primary" : "btn btn-quiet"}
              style={{ padding: "8px 12px" }}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading-panel">Memuat katalog grosir…</div>
      ) : (
        <div className="biz-dash-grid" style={{ marginTop: 16 }}>
          {filtered.slice(0, 24).map((p) => {
            const unitPrice = resolveBusinessUnitPrice(p, p.moq);
            return (
              <article key={p.id} className="biz-panel" style={{ display: "flex", gap: 14 }}>
                <Image
                  src={p.image}
                  alt={p.name}
                  width={84}
                  height={84}
                  style={{ width: 84, height: 84, borderRadius: 12, objectFit: "cover", flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <small style={{ color: "#627064" }}>
                    {p.sku} · MOQ {p.moq} · Stok {p.stock}
                  </small>
                  <h3 style={{ margin: "2px 0 4px", fontSize: 15, color: "var(--forest)" }}>{p.name}</h3>
                  <strong style={{ fontSize: 16, color: "var(--forest)" }}>
                    {formatRupiah(unitPrice)}
                  </strong>{" "}
                  <small style={{ color: "#627064" }}>/ {p.unit}</small>
                  <div style={{ fontSize: 11.5, color: "#5f6d61", marginTop: 4 }}>
                    {p.contractPrice ? "Harga Kontrak Usaha · " : ""}
                    {p.tiers.map((t) => `≥${t.minQty}: ${formatRupiah(t.unitPrice)}`).join(" | ")}
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ marginTop: 10, padding: "8px 14px" }}
                    onClick={() => addToCart(p, p.moq)}
                  >
                    <Plus size={14} /> Tambah ({p.moq})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
