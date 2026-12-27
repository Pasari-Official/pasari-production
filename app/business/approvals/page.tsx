"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CheckSquare, X } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { MOCK_APPROVALS } from "@/lib/mock-data/business";
import { formatRupiah } from "@/lib/data";

export default function BusinessApprovalsPage() {
  const { activeBusiness, permissions } = useBusiness();
  const [approvals, setApprovals] = useState(MOCK_APPROVALS);

  if (!permissions.canApproveOrder) {
    return (
      <div className="biz-panel">
        <h2>Akses Dibatasi</h2>
        <p className="biz-empty-note">Hanya Owner atau Approver yang dapat meninjau antrean persetujuan.</p>
      </div>
    );
  }

  const list = approvals.filter((a) => a.businessId === activeBusiness?.id);

  const decide = (id: string, status: "approved" | "rejected") => {
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status, decidedBy: "Approver" } : a)),
    );
  };

  return (
    <div className="biz-dashboard">
      <div className="biz-page-head">
        <div>
          <span className="eyebrow">KONTROL PESANAN</span>
          <h1>Antrean Persetujuan</h1>
          <p>Pesanan di atas batas persetujuan memerlukan keputusan sebelum diproses.</p>
        </div>
      </div>

      <section className="biz-panel" style={{ marginTop: 16 }}>
        <div className="biz-panel-head">
          <h2>
            <CheckSquare size={18} /> Daftar Persetujuan ({list.length})
          </h2>
        </div>
        {list.length === 0 ? (
          <p className="biz-empty-note">Tidak ada pesanan yang menunggu persetujuan.</p>
        ) : (
          <div className="biz-list">
            {list.map((a) => (
              <div key={a.id} className="biz-list-row">
                <div>
                  <Link href={`/business/orders/${a.orderId}`}>
                    <b>{a.orderRef}</b>
                  </Link>
                  <small>
                    Diajukan oleh {a.requestedBy} · Total {formatRupiah(a.total)}
                  </small>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {a.status === "pending" ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: "7px 12px" }}
                        onClick={() => decide(a.id, "approved")}
                      >
                        <Check size={14} /> Setujui
                      </button>
                      <button
                        type="button"
                        className="btn btn-quiet"
                        style={{ padding: "7px 12px", color: "#b91c1c" }}
                        onClick={() => decide(a.id, "rejected")}
                      >
                        <X size={14} /> Tolak
                      </button>
                    </>
                  ) : (
                    <span className="biz-status">{a.status}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
