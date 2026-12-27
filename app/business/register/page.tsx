"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2 } from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import { SelectDropdown } from "@/components/SelectDropdown";
import type { Business } from "@/lib/business/types";

export default function BusinessRegisterPage() {
  const router = useRouter();
  const { registerBusiness } = useBusiness();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Business["category"]>("Restoran");
  const [picName, setPicName] = useState("");
  const [picPhone, setPicPhone] = useState("");
  const [picEmail, setPicEmail] = useState("");
  const [npwp, setNpwp] = useState("");
  const [error, setError] = useState("");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3 || picName.trim().length < 2 || !picPhone.trim() || !picEmail.includes("@")) {
      setError("Lengkapi nama usaha, penanggung jawab, nomor WhatsApp, dan email yang valid.");
      return;
    }
    registerBusiness({ name: name.trim(), category, picName: picName.trim(), picPhone: picPhone.trim(), picEmail: picEmail.trim(), npwp: npwp.trim() || undefined });
    router.push("/business/status");
  };

  return (
    <div className="biz-panel" style={{ maxWidth: 640 }}>
      <div className="biz-panel-head">
        <h2>
          <Building2 size={18} /> Pendaftaran Usaha Baru
        </h2>
      </div>
      <form onSubmit={onSubmit} className="account-profile-form" noValidate>
        <label>
          <span>Nama Usaha *</span>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Warung Makan Berkah" required />
        </label>
        <label>
          <span>Kategori Usaha *</span>
          <SelectDropdown
            ariaLabel="Kategori Usaha"
            value={category}
            onChange={(v) => setCategory(v as Business["category"])}
            options={[
              { value: "Warung", label: "Warung" },
              { value: "Restoran", label: "Restoran" },
              { value: "Katering", label: "Katering" },
              { value: "Toko", label: "Toko" },
              { value: "Hotel", label: "Hotel" },
              { value: "Lainnya", label: "Lainnya" },
            ]}
          />
        </label>
        <label>
          <span>Nama Penanggung Jawab (PIC) *</span>
          <input type="text" value={picName} onChange={(e) => setPicName(e.target.value)} placeholder="Nama lengkap PIC" required />
        </label>
        <div className="account-form-row">
          <label>
            <span>Nomor WhatsApp *</span>
            <input type="tel" value={picPhone} onChange={(e) => setPicPhone(e.target.value)} placeholder="081234567890" required />
          </label>
          <label>
            <span>Email Usaha *</span>
            <input type="email" value={picEmail} onChange={(e) => setPicEmail(e.target.value)} placeholder="admin@usaha.co.id" required />
          </label>
        </div>
        <label>
          <span>NPWP (opsional)</span>
          <input type="text" value={npwp} onChange={(e) => setNpwp(e.target.value)} placeholder="00.000.000.0-000.000" />
        </label>
        {error && <p className="portal-alert is-error">{error}</p>}
        <button type="submit" className="btn btn-primary">
          <CheckCircle2 size={16} /> Kirim Pendaftaran
        </button>
      </form>
    </div>
  );
}
