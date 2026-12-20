"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAuthActions } from "@insforge/sdk/ssr";
import { insforgeEnv, isInsforgeConfigured } from "@/lib/insforge/config";
import { getAdminClient, getUserClient } from "@/lib/insforge/server";
import { normalizePhone } from "@/lib/orders";

export type PortalAuthState = {
  error?: string;
  success?: string;
  requireVerification?: boolean;
  email?: string;
} | null;

/** Only allow same-site relative paths (prevents open redirect attacks). */
function safeCustomerNext(v: FormDataEntryValue | string | null | undefined): string {
  if (typeof v !== "string") return "/akun";
  const trimmed = v.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/akun";
  }
  if (/^\/[A-Za-z0-9\-_/?=&%]*$/.test(trimmed)) return trimmed;
  return "/akun";
}

async function ensureCustomerProfile(userId: string, email: string, fullName: string, phone?: string | null) {
  try {
    const admin = getAdminClient();
    const { data: existing } = await admin.database
      .from("customer_profiles")
      .select("user_id")
      .eq("user_id", userId)
      .limit(1);
    if (existing && existing.length > 0) return;

    const cleanName = fullName.trim().length >= 2 ? fullName.trim() : email.split("@")[0] || "Pelanggan PASARI";
    const cleanPhone = phone ? normalizePhone(phone) : null;
    await admin.database.from("customer_profiles").insert([
      {
        user_id: userId,
        email: email.trim().toLowerCase(),
        full_name: cleanName,
        phone: cleanPhone && /^\+?[0-9]{8,15}$/.test(cleanPhone) ? cleanPhone : null,
      },
    ]);
  } catch {
    // Non-fatal: getCustomerSession falls back to auth user metadata.
  }
}

export async function customerSignIn(_prev: PortalAuthState, form: FormData): Promise<PortalAuthState> {
  if (!isInsforgeConfigured()) return { error: "Layanan autentikasi belum dikonfigurasi." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeCustomerNext(form.get("next"));

  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };

  const { url, anonKey } = insforgeEnv();
  const auth = createAuthActions({ baseUrl: url, anonKey, cookies: await cookies() });
  const { data, error } = await auth.signInWithPassword({ email, password });

  if (error) {
    if (error.statusCode === 429) return { error: "Terlalu banyak percobaan. Coba beberapa menit lagi." };
    if (error.statusCode === 403) return { error: "Email belum diverifikasi. Silakan periksa kotak masuk Anda." };
    return { error: "Email atau kata sandi salah." };
  }

  if (data?.user?.id && data.user.email) {
    const profileName =
      typeof data.user.profile?.name === "string" ? data.user.profile.name : data.user.email.split("@")[0];
    await ensureCustomerProfile(data.user.id, data.user.email, profileName);
  }

  redirect(next);
}

export async function customerSignUp(_prev: PortalAuthState, form: FormData): Promise<PortalAuthState> {
  if (!isInsforgeConfigured()) return { error: "Layanan pendaftaran belum dikonfigurasi." };
  const fullName = String(form.get("fullName") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeCustomerNext(form.get("next"));

  if (fullName.length < 2) return { error: "Nama lengkap minimal 2 karakter." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Format email tidak valid." };
  if (password.length < 6) return { error: "Kata sandi minimal 6 karakter." };

  const normalizedPhone = phone ? normalizePhone(phone) : "";
  if (phone && !/^\+?[0-9]{8,15}$/.test(normalizedPhone)) {
    return { error: "Nomor WhatsApp tidak valid (contoh: 08123456789)." };
  }

  const { url, anonKey } = insforgeEnv();
  const auth = createAuthActions({ baseUrl: url, anonKey, cookies: await cookies() });
  const { data, error } = await auth.signUp({ email, password, name: fullName });

  if (error) {
    if (error.statusCode === 409) return { error: "Email sudah terdaftar. Silakan masuk dengan kata sandi Anda." };
    if (error.statusCode === 429) return { error: "Terlalu banyak percobaan. Coba lagi nanti." };
    return { error: error.message || "Gagal mendaftar. Silakan periksa data Anda." };
  }

  if (data?.user?.id) {
    await ensureCustomerProfile(data.user.id, email, fullName, normalizedPhone || null);
  }

  if (data?.requireEmailVerification) {
    return {
      requireVerification: true,
      email,
      success: "Akun berhasil dibuat. Periksa email Anda untuk verifikasi sebelum masuk.",
    };
  }

  redirect(next);
}

export async function customerResetPassword(
  _prev: PortalAuthState,
  form: FormData,
): Promise<PortalAuthState> {
  if (!isInsforgeConfigured()) return { error: "Layanan belum dikonfigurasi." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Masukkan alamat email yang valid." };

  const client = await getUserClient();
  const { error } = await client.auth.sendResetPasswordEmail({ email });
  if (error) {
    return { error: "Permintaan reset kata sandi belum dapat dikirim saat ini." };
  }
  return {
    success: "Jika email terdaftar, instruksi reset kata sandi telah dikirim ke kotak masuk Anda.",
  };
}

export async function customerOAuthSignIn(provider: "google" | "apple", nextPath: string) {
  if (!isInsforgeConfigured()) return { error: "Layanan OAuth belum dikonfigurasi." };
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host") || "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const safeNext = safeCustomerNext(nextPath);
  const redirectTo = `${proto}://${host}${safeNext}`;

  const { url, anonKey } = insforgeEnv();
  const auth = createAuthActions({ baseUrl: url, anonKey, cookies: await cookies() });
  const { data, error } = await auth.signInWithOAuth({ provider, redirectTo });

  if (error || !data?.url) {
    return {
      error: `Login dengan ${provider === "google" ? "Google" : "Apple"} belum diaktifkan di server. Silakan masuk dengan email.`,
    };
  }

  redirect(data.url);
}

export async function customerSignOut() {
  if (isInsforgeConfigured()) {
    const { url, anonKey } = insforgeEnv();
    await createAuthActions({ baseUrl: url, anonKey, cookies: await cookies() }).signOut();
  }
  redirect("/portal");
}
