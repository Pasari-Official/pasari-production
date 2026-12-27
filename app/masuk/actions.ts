"use server";
import { redirect } from "next/navigation";
import { isDbConfigured } from "@/lib/db/config";
import { clearStaffSessionCookie, getStaffSession, setStaffSessionCookie, verifyPassword } from "@/lib/db/auth";
import { query } from "@/lib/db/pool";

export type SignInState = { error: string } | null;

// Only same-site relative paths under /admin are accepted (prevents open redirects).
const safeNext = (v: FormDataEntryValue | null) => (typeof v === "string" && /^\/admin(\/[A-Za-z0-9\-_/]*)?$/.test(v) ? v : "/admin");

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  if (!isDbConfigured()) return { error: "Database belum dikonfigurasi." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Email dan kata sandi wajib diisi." };

  const { rows } = await query<{ user_id: string; password_hash: string | null; status: string }>(
    "SELECT user_id, password_hash, status FROM public.staff_profiles WHERE lower(email) = $1 LIMIT 1",
    [email]
  );
  const staff = rows[0];
  if (!staff || !staff.password_hash || !verifyPassword(password, staff.password_hash)) {
    return { error: "Email atau kata sandi salah." };
  }
  if (staff.status !== "active") {
    return { error: "Akun ini tidak memiliki akses staf PASARI." };
  }

  await setStaffSessionCookie(staff.user_id);
  if (!(await getStaffSession())) {
    await clearStaffSessionCookie();
    return { error: "Akun ini tidak memiliki akses staf PASARI." };
  }
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  await clearStaffSessionCookie();
  redirect("/masuk");
}
