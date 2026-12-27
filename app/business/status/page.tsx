"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock3, XCircle } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";

const STATUS_MAP = {
  pending: { label: "Menunggu Verifikasi", desc: "Tim PASARI sedang meninjau data usaha Anda (maksimal 1×24 jam).", icon: <Clock3 size={28} /> },
  needs_revision: { label: "Perlu Perbaikan", desc: "Mohon perbarui data atau dokumen usaha agar verifikasi dapat dilanjutkan.", icon: <AlertCircle size={28} /> },
  approved: { label: "Disetujui", desc: "Akun usaha Anda aktif. Anda dapat langsung berbelanja grosir di katalog B2B.", icon: <CheckCircle2 size={28} /> },
  rejected: { label: "Ditolak", desc: "Pendaftaran belum dapat disetujui. Hubungi tim PASARI untuk informasi lebih lanjut.", icon: <XCircle size={28} /> },
} as const;

export default function BusinessStatusPage() {
  const { activeBusiness } = useBusiness();
  if (!activeBusiness) return <div className="loading-panel">Memuat status usaha…</div>;

  const info = STATUS_MAP[activeBusiness.status];

  return (
    <div className="biz-panel" style={{ maxWidth: 600, textAlign: "center", padding: 32 }}>
      <div style={{ display: "inline-grid", placeItems: "center", width: 56, height: 56, borderRadius: 16, background: "#eaf4e7", color: "var(--green)", marginBottom: 14 }}>
        {info.icon}
      </div>
      <span className="eyebrow">STATUS VERIFIKASI USAHA</span>
      <h1 style={{ margin: "8px 0 6px", color: "var(--forest)" }}>{activeBusiness.name}</h1>
      <p style={{ margin: "0 0 18px", color: "#5f6d61" }}>
        Status saat ini: <b>{info.label}</b>. {info.desc}
      </p>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <Link href="/business/dashboard" className="btn btn-primary">
          Buka Dashboard
        </Link>
        <Link href="/business/catalog" className="btn btn-quiet">
          Lihat Katalog Grosir
        </Link>
      </div>
    </div>
  );
}
