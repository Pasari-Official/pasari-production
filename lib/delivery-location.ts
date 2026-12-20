export const DELIVERY_LOCATION_KEY = "pasari_delivery_location";
export const DELIVERY_LOCATION_EVENT = "pasari-location-change";

export type PickupLocationId = "toko-jakarta" | "gudang-bekasi";

export interface DeliveryLocation {
  mode: "delivery" | "pickup";
  label: string;
  pickupId?: PickupLocationId;
  province?: string;
  city?: string;
  district?: string;
  village?: string;
  postalCode?: string;
  address?: string;
}

export interface PickupLocationInfo {
  id: PickupLocationId;
  label: string;
  title: string;
  subtitle: string;
  hours?: string;
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
  address: string;
}

export const PICKUP_LOCATIONS: Record<PickupLocationId, PickupLocationInfo> = {
  "toko-jakarta": {
    id: "toko-jakarta",
    label: "Ambil di Toko PASARI Jakarta",
    title: "Ambil sendiri di Toko PASARI Jakarta",
    subtitle: "Tanpa ongkir, siap diambil di hari yang sama",
    province: "DKI Jakarta",
    city: "Jakarta Selatan",
    district: "Kebayoran Baru",
    village: "Senayan",
    postalCode: "12190",
    address: "Toko PASARI Jakarta, Jl. Senopati No. 45 (Ambil di Toko)",
  },
  "gudang-bekasi": {
    id: "gudang-bekasi",
    label: "Ambil di Gudang PASARI Bekasi",
    title: "Ambil sendiri di Gudang PASARI Bekasi",
    subtitle: "Tanpa ongkir, bayar online",
    hours: "Sen–Jum 09.00–17.00 · Sab 10.00–14.00 · Min tutup",
    province: "Jawa Barat",
    city: "Kota Bekasi",
    district: "Medansatria",
    village: "Pejuang",
    postalCode: "17131",
    address: "Gudang PASARI Bekasi, Harapan Indah Blok B2 (Ambil di Gudang)",
  },
};

export interface PresetArea {
  label: string;
  province: string;
  city: string;
  district: string;
  village: string;
  postalCode: string;
}

export const PRESET_AREAS: PresetArea[] = [
  {
    label: "Jakarta Selatan · Kebayoran Baru",
    province: "DKI Jakarta",
    city: "Jakarta Selatan",
    district: "Kebayoran Baru",
    village: "Senayan",
    postalCode: "12190",
  },
  {
    label: "Jakarta Pusat · Menteng",
    province: "DKI Jakarta",
    city: "Jakarta Pusat",
    district: "Menteng",
    village: "Menteng",
    postalCode: "10310",
  },
  {
    label: "Jakarta Barat · Puri Indah",
    province: "DKI Jakarta",
    city: "Jakarta Barat",
    district: "Kembangan",
    village: "Kembangan Selatan",
    postalCode: "11610",
  },
  {
    label: "Tangerang Selatan · Bintaro",
    province: "Banten",
    city: "Tangerang Selatan",
    district: "Pondok Aren",
    village: "Pondok Jaya",
    postalCode: "15224",
  },
  {
    label: "Bekasi · Harapan Indah",
    province: "Jawa Barat",
    city: "Kota Bekasi",
    district: "Medansatria",
    village: "Pejuang",
    postalCode: "17131",
  },
  {
    label: "Depok · Margonda",
    province: "Jawa Barat",
    city: "Kota Depok",
    district: "Beji",
    village: "Kemiri Muka",
    postalCode: "16423",
  },
];

export function readSavedLocation(): DeliveryLocation | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DELIVERY_LOCATION_KEY);
    if (!raw) return null;
    if (raw.startsWith("{")) {
      const parsed = JSON.parse(raw) as DeliveryLocation;
      return parsed && typeof parsed.label === "string" ? parsed : null;
    }
    return { mode: "delivery", label: raw, address: raw };
  } catch {
    return null;
  }
}

export function saveDeliveryLocation(location: DeliveryLocation): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DELIVERY_LOCATION_KEY, JSON.stringify(location));
    window.dispatchEvent(new CustomEvent(DELIVERY_LOCATION_EVENT, { detail: location }));
  } catch {
    // ignore storage errors
  }
}
