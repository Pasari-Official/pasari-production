"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAuthActions } from "@insforge/sdk/ssr";
import { getStaffSession } from "@/lib/insforge/server";
import { insforgeEnv, isInsforgeConfigured } from "@/lib/insforge/config";

export type SignInState = { error: string } | null;

// Only same-site relative paths under /admin are accepted (prevents open redirects).
const safeNext = (v: FormDataEntryValue | null) => (typeof v === "string" && /^\/admin(\/[A-Za-z0-9\-_/]*)?$/.test(v) ? v : "/admin");

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  if (!isInsforgeConfigured()) return { error: "Backend belum dikonfigurasi." };
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };

  const { url, anonKey } = insforgeEnv();
  const auth = createAuthActions({ baseUrl: url, anonKey, cookies: await cookies() });
  const { error } = await auth.signInWithPassword({ email, password });
  if (error) return { error: error.statusCode === 429 ? "Terlalu banyak percobaan. Coba lagi nanti." : "Email atau kata sandi salah." };

  // Signing in is not enough: the account must also be an active staff member.
  if (!(await getStaffSession())) {
    await auth.signOut();
    return { error: "Akun ini tidak memiliki akses staf PASARI." };
  }
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  if (isInsforgeConfigured()) {
    const { url, anonKey } = insforgeEnv();
    await createAuthActions({ baseUrl: url, anonKey, cookies: await cookies() }).signOut();
  }
  redirect("/masuk");
}
