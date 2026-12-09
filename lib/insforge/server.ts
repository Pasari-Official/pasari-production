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

const ROLES: readonly Role[] = ["admin", "sales_manager", "sales_rep", "pricing_manager", "finance_manager", "viewer"];

/** Resolves the signed-in user AND their active staff role from the database (never from client input). */
export async function getStaffSession(): Promise<StaffSession | null> {
  if (!isInsforgeConfigured()) return null;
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
