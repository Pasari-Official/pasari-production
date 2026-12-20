"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Crosshair, Search, Store, Warehouse, X } from "lucide-react";
import {
  PICKUP_LOCATIONS,
  PRESET_AREAS,
  type DeliveryLocation,
  type PickupLocationId,
} from "@/lib/delivery-location";

interface DeliveryLocationModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (location: DeliveryLocation) => void;
}

/** Delivery location picker modal inspired by modern grocery UX. */
export function DeliveryLocationModal({ open, onClose, onSelect }: DeliveryLocationModalProps) {
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const choose = (location: DeliveryLocation) => {
    onSelect(location);
    onClose();
  };

  const handleUseCurrentLocation = () => {
    setGeoError("");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoError("Perangkat tidak mendukung deteksi lokasi otomatis.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        choose({
          mode: "delivery",
          label: `Lokasi saat ini (${lat}, ${lng})`,
          address: `Titik koordinat ${lat}, ${lng}`,
        });
      },
      () => {
        setLocating(false);
        setGeoError("Izin lokasi ditolak. Pilih area atau tulis alamat secara manual.");
      },
      { timeout: 8000 },
    );
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      choose({
        mode: "delivery",
        label: trimmed,
        address: trimmed,
      });
    }
  };

  const choosePickup = (id: PickupLocationId) => {
    const info = PICKUP_LOCATIONS[id];
    choose({
      mode: "pickup",
      pickupId: info.id,
      label: info.label,
      province: info.province,
      city: info.city,
      district: info.district,
      village: info.village,
      postalCode: info.postalCode,
      address: info.address,
    });
  };

  const qNorm = query.trim().toLowerCase();
  const suggestions = qNorm
    ? PRESET_AREAS.filter((a) => a.label.toLowerCase().includes(qNorm))
    : [];

  return (
    <div className="delivery-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="delivery-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delivery-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="delivery-modal-head">
          <h2 id="delivery-modal-title">Lokasi pengiriman</h2>
          <button
            type="button"
            className="delivery-modal-close"
            aria-label="Tutup"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <p className="delivery-modal-desc">
          Produk yang tampil menyesuaikan lokasi terdekat dari alamatmu, jadi semuanya bisa dikirim.
        </p>

        <button
          type="button"
          className="delivery-gps-btn"
          onClick={handleUseCurrentLocation}
          disabled={locating}
        >
          <Crosshair size={20} />
          <span>
            <b>{locating ? "Mendeteksi lokasi..." : "Gunakan lokasi saat ini"}</b>
            <small>Lokasi hanya dipakai untuk alamat pengiriman.</small>
          </span>
        </button>

        {geoError && (
          <p className="delivery-geo-error" role="alert">
            {geoError}
          </p>
        )}

        <form className="delivery-search-box" onSubmit={handleSearchSubmit}>
          <Search size={18} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari jalan, perumahan atau gedung"
            aria-label="Cari jalan, perumahan atau gedung"
          />
        </form>

        {suggestions.length > 0 && (
          <div className="delivery-suggestions">
            {suggestions.map((area) => (
              <button
                key={area.label}
                type="button"
                onClick={() =>
                  choose({
                    mode: "delivery",
                    label: area.label,
                    province: area.province,
                    city: area.city,
                    district: area.district,
                    village: area.village,
                    postalCode: area.postalCode,
                  })
                }
              >
                {area.label}
              </button>
            ))}
          </div>
        )}

        <div className="delivery-pickup-list">
          {(["toko-jakarta", "gudang-bekasi"] as PickupLocationId[]).map((id) => {
            const info = PICKUP_LOCATIONS[id];
            return (
              <button
                key={id}
                type="button"
                className="delivery-pickup-card"
                onClick={() => choosePickup(id)}
              >
                {id === "toko-jakarta" ? <Store size={20} /> : <Warehouse size={20} />}
                <span>
                  <b>{info.title}</b>
                  <small>{info.subtitle}</small>
                  {info.hours && <small>{info.hours}</small>}
                </span>
              </button>
            );
          })}
        </div>

        <div className="delivery-account-box">
          <span>Sudah punya akun PASARI?</span>
          <Link href="/akun" onClick={onClose}>
            Masuk, pakai alamat tersimpan
          </Link>
        </div>

        <p className="delivery-modal-foot">Produk yang tampil mengikuti lokasi yang dipilih.</p>
      </div>
    </div>
  );
}
