"use server";

import { revalidatePath } from "next/cache";
import { getCustomerSession, getUserClient } from "@/lib/insforge/server";
import { normalizePhone } from "@/lib/orders";

export type AccountUpdateState = { error?: string; success?: string } | null;

export async function updateCustomerProfile(
  _prev: AccountUpdateState,
  form: FormData,
): Promise<AccountUpdateState> {
  const session = await getCustomerSession();
  if (!session) return { error: "Sesi berakhir. Silakan masuk kembali." };

  const fullName = String(form.get("fullName") ?? "").trim();
  const phoneRaw = String(form.get("phone") ?? "").trim();
  const address = String(form.get("address") ?? "").trim();
  const postalRaw = String(form.get("postalCode") ?? "").trim();
  const city = String(form.get("city") ?? "").trim();

  if (fullName.length < 2) return { error: "Nama lengkap minimal 2 karakter." };
  const cleanPhone = phoneRaw ? normalizePhone(phoneRaw) : "";
  if (phoneRaw && !/^\+?[0-9]{8,15}$/.test(cleanPhone)) {
    return { error: "Format nomor WhatsApp tidak valid." };
  }
  if (postalRaw && !/^[0-9]{5}$/.test(postalRaw)) {
    return { error: "Kode pos harus terdiri dari 5 digit angka." };
  }

  const client = await getUserClient();
  const payload = {
    user_id: session.userId,
    email: session.email,
    full_name: fullName,
    phone: cleanPhone || null,
    default_city: city || null,
    default_postal_code: postalRaw || null,
    default_address: address || null,
    updated_at: new Date().toISOString(),
  };

  const { data: existing } = await client.database
    .from("customer_profiles")
    .select("user_id")
    .eq("user_id", session.userId)
    .limit(1);

  const result =
    existing && existing.length > 0
      ? await client.database
          .from("customer_profiles")
          .update(payload)
          .eq("user_id", session.userId)
      : await client.database.from("customer_profiles").insert([payload]);

  if (result.error) {
    return { error: "Gagal menyimpan profil. Silakan coba lagi." };
  }

  revalidatePath("/akun");
  revalidatePath("/checkout");
  return { success: "Profil dan alamat tersimpan." };
}
