import { cookies } from "next/headers";
import { createClient, createAdminClient } from "@insforge/sdk";
import { createServerClient } from "@insforge/sdk/ssr";
import { insforgeEnv, isInsforgeAdminConfigured, isInsforgeConfigured } from "./config";
import { hasPermission, type Permission, type Role } from "@/lib/rbac";

if (typeof window !== "undefined") throw new Error("lib/insforge/server must not be imported in the browser");

/** Anonymous client: public catalog reads. No cookies, safe for static generation. */
export function getPublicClient() {
  const { url, anonKey } = insforgeEnv();
  if (!url || !anonKey) throw new Error("InsForge belum dikonfigurasi (NEXT_PUBLIC_INSFORGE_URL / NEXT_PUBLIC_INSFORGE_ANON_KEY)");
  return createClient({ baseUrl: url, anonKey });
}

/** User-scoped client: reads the access-token cookie, so RLS applies as the signed-in staff member. */
export async function getUserClient() {
  const { url, anonKey } = insforgeEnv();
  return createServerClient({ baseUrl: url, anonKey, cookies: await cookies() });
}

/** Project-admin client (bypasses RLS). Only for trusted server code after the caller was authorized. */
export function getAdminClient() {
  const { url, apiKey } = insforgeEnv();
  if (!isInsforgeAdminConfigured()) throw new Error("INSFORGE_API_KEY belum dikonfigurasi");
  return createAdminClient({ baseUrl: url, apiKey });
}

export type StaffSession = { userId: string; email: string; name: string; role: Role };
export type CustomerSession = {
  userId: string;
  email: string;
  fullName: string;
  phone: string | null;
  defaultProvince: string | null;
  defaultCity: string | null;
  defaultDistrict: string | null;
  defaultVillage: string | null;
  defaultPostalCode: string | null;
  defaultAddress: string | null;
};

const ROLES: readonly Role[] = ["admin", "sales_manager", "sales_rep", "pricing_manager", "finance_manager", "viewer"];

/** Resolves the signed-in customer AND their profile from customer_profiles (RLS-enforced). */
export async function getCustomerSession(): Promise<CustomerSession | null> {
  if (!isInsforgeConfigured()) return null;
  try {
    const client = await getUserClient();
    const { data, error } = await client.auth.getCurrentUser();
    const user = data?.user;
    if (error || !user || !user.email) return null;

    const { data: rows } = await client.database
      .from("customer_profiles")
      .select(
        "user_id, full_name, email, phone, default_province, default_city, default_district, default_village, default_postal_code, default_address",
      )
      .eq("user_id", user.id)
      .limit(1);

    if (rows && rows.length > 0) {
      const r = rows[0] as {
        user_id: string;
        full_name: string;
        email: string;
        phone: string | null;
        default_province: string | null;
        default_city: string | null;
        default_district: string | null;
        default_village: string | null;
        default_postal_code: string | null;
        default_address: string | null;
      };
      return {
        userId: r.user_id,
        email: r.email,
        fullName: r.full_name,
        phone: r.phone,
        defaultProvince: r.default_province,
        defaultCity: r.default_city,
        defaultDistrict: r.default_district,
        defaultVillage: r.default_village,
        defaultPostalCode: r.default_postal_code,
        defaultAddress: r.default_address,
      };
    }

    // Do not treat a staff-only admin session as a customer session unless they also registered a customer profile.
    const { data: staffRows } = await client.database
      .from("staff_profiles")
      .select("user_id")
      .eq("user_id", user.id)
      .limit(1);
    if (staffRows && staffRows.length > 0) return null;

    const fallbackName =
      (typeof user.profile?.name === "string" && user.profile.name.trim()) ||
      user.email.split("@")[0] ||
      "Pelanggan PASARI";

    return {
      userId: user.id,
      email: user.email,
      fullName: fallbackName,
      phone: null,
      defaultProvince: null,
      defaultCity: null,
      defaultDistrict: null,
      defaultVillage: null,
      defaultPostalCode: null,
      defaultAddress: null,
    };
  } catch {
    return null;
  }
}

/** Resolves the signed-in user AND their active staff role from the database (never from client input). */
export async function getStaffSession(): Promise<StaffSession | null> {
  if (!isInsforgeConfigured()) return null;
  try {
    const client = await getUserClient();
    const { data, error } = await client.auth.getCurrentUser();
    const user = data?.user;
    if (error || !user) return null;
    const { data: rows, error: dbError } = await client.database
      .from("staff_profiles").select("role, full_name, email, status").eq("user_id", user.id).limit(1);
    if (dbError || !rows?.length) return null;
    const row = rows[0] as { role: string; full_name: string; email: string; status: string };
    if (row.status !== "active" || !ROLES.includes(row.role as Role)) return null;
    return { userId: user.id, email: row.email, name: row.full_name, role: row.role as Role };
  } catch {
    return null;
  }
}

export class AuthError extends Error {
  constructor(public code: "unauthenticated" | "forbidden", message: string) { super(message); }
}

/** Use at the top of every server action / route handler that mutates data. */
export async function requireStaff(permission: Permission): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) throw new AuthError("unauthenticated", "Sesi berakhir. Silakan masuk kembali.");
  if (!hasPermission(session.role, permission)) throw new AuthError("forbidden", `Peran Anda tidak memiliki izin ${permission}.`);
  return session;
}
