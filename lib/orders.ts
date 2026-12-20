import { getAvailableSlots, isValidOptionalEmail, isValidWhatsApp, SHIPPING_FEE, type DeliveryType } from "./checkout-utils.ts";
import { PICKUP_LOCATIONS, type PickupLocationId } from "./delivery-location.ts";

export { SHIPPING_FEE };
export const PAYMENT_METHODS = ["transfer", "qris", "ewallet", "cod"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export type ParsedOrder = {
  customer: { name: string; phone: string; email: string; province: string; city: string; district: string; village: string; postalCode: string; address: string; note: string };
  delivery: { type: DeliveryType; date: string; slot: string };
  payment: PaymentMethod;
  shippingFee: number;
  pickupLocationId: PickupLocationId | null;
  items: { id: number; qty: number }[];
};

/** A Date whose local getters (getHours, getDate…) read Asia/Jakarta wall-clock time, regardless of server timezone. */
export function jakartaNow(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
    .formatToParts(now).reduce<Record<string, string>>((acc, p) => { acc[p.type] = p.value; return acc; }, {});
  return new Date(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
}

/** Indonesian mobile number -> +62… (digits only after the plus). */
export function normalizePhone(value: string): string {
  const compact = value.trim().replace(/[\s()-]/g, "");
  if (compact.startsWith("+")) return compact;
  if (compact.startsWith("0")) return `+62${compact.slice(1)}`;
  if (compact.startsWith("62")) return `+${compact}`;
  return compact;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max + 1) : "");

export function parseOrderInput(body: unknown, now: Date = jakartaNow()): { ok: true; value: ParsedOrder } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const c = (b.customer && typeof b.customer === "object" ? b.customer : {}) as Record<string, unknown>;
  const d = (b.delivery && typeof b.delivery === "object" ? b.delivery : {}) as Record<string, unknown>;

  const rawPickup = typeof b.pickupLocationId === "string" ? b.pickupLocationId : "";
  const pickupInfo = Object.prototype.hasOwnProperty.call(PICKUP_LOCATIONS, rawPickup)
    ? PICKUP_LOCATIONS[rawPickup as PickupLocationId]
    : null;
  if (rawPickup && !pickupInfo) errors.push("Lokasi ambil sendiri tidak valid.");

  const name = str(c.name, 100), phoneRaw = str(c.phone, 30), email = str(c.email, 120);
  const province = pickupInfo ? pickupInfo.province : str(c.province, 80);
  const city = pickupInfo ? pickupInfo.city : str(c.city, 80);
  const district = pickupInfo ? pickupInfo.district : str(c.district, 80);
  const village = pickupInfo ? pickupInfo.village : str(c.village, 80);
  const postalCode = pickupInfo ? pickupInfo.postalCode : str(c.postalCode, 5);
  const address = pickupInfo ? pickupInfo.address : str(c.address, 300);
  const note = str(c.note, 300);

  if (name.length < 2 || name.length > 100) errors.push("Nama penerima harus 2–100 karakter.");
  if (!isValidWhatsApp(phoneRaw)) errors.push("Nomor WhatsApp tidak valid.");
  if (!isValidOptionalEmail(email) || email.length > 120) errors.push("Format email tidak valid.");
  for (const [label, v] of [["Provinsi", province], ["Kota/kabupaten", city], ["Kecamatan", district], ["Kelurahan", village]] as const)
    if (!v || v.length > 80) errors.push(`${label} wajib diisi (maks 80 karakter).`);
  if (!/^\d{5}$/.test(postalCode)) errors.push("Kode pos harus 5 digit.");
  if (address.length < 8 || address.length > 300) errors.push("Alamat lengkap harus 8–300 karakter.");
  if (note.length > 300) errors.push("Catatan kurir maksimal 300 karakter.");

  const type = d.type === "same-day" || d.type === "scheduled" ? d.type : null;
  const date = typeof d.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : "";
  const slot = typeof d.slot === "string" ? d.slot : "";
  if (!type) errors.push("Jenis pengiriman tidak valid.");
  else if (!date) errors.push("Tanggal pengiriman tidak valid.");
  else if (!getAvailableSlots(type, date, now).includes(slot)) errors.push("Slot pengiriman tidak tersedia. Pilih slot lain.");

  const payment = PAYMENT_METHODS.find((m) => m === b.payment);
  if (!payment) errors.push("Metode pembayaran tidak valid.");

  const rawItems: { id?: unknown; qty?: unknown }[] = Array.isArray(b.items) ? b.items : [];
  const items: { id: number; qty: number }[] = [];
  const seen = new Set<number>();
  if (!rawItems.length || rawItems.length > 50) errors.push("Keranjang harus berisi 1–50 produk.");
  for (const it of rawItems) {
    const id = Number(it?.id), qty = Number(it?.qty);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(qty) || qty < 1 || qty > 99) { errors.push("Item keranjang tidak valid."); break; }
    if (seen.has(id)) { errors.push("Produk duplikat dalam keranjang."); break; }
    seen.add(id); items.push({ id, qty });
  }

  if (errors.length || !type || !payment) return { ok: false, errors: errors.length ? errors : ["Data pesanan tidak valid."] };
  const shippingFee = pickupInfo ? 0 : SHIPPING_FEE;
  return { ok: true, value: { customer: { name, phone: normalizePhone(phoneRaw), email, province, city, district, village, postalCode, address, note }, delivery: { type, date, slot }, payment, shippingFee, pickupLocationId: pickupInfo?.id ?? null, items } };
}

/** The checkout function raises "…(tersisa N) [pid=ID;avail=N]" on a stock shortage; split it into UI-friendly parts. */
export function parseStockError(message: string): { message: string; productId: number; available: number } | null {
  const m = /^([\s\S]*?)\s*\[pid=(\d+);avail=(\d+)\]\s*$/.exec(message);
  return m ? { message: m[1], productId: Number(m[2]), available: Number(m[3]) } : null;
}

/** Tiny in-memory limiter. Per-instance only; put a WAF / Turnstile in front for real abuse protection. */
const hits = new Map<string, number[]>();
export function rateLimited(key: string, limit = 8, windowMs = 10 * 60_000, now = Date.now()): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) { hits.set(key, recent); return true; }
  recent.push(now); hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}
