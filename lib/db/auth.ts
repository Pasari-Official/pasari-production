import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { dbEnv, isDbConfigured } from "./config";
import { query } from "./pool";
import { hasPermission, type Permission, type Role } from "@/lib/rbac";

if (typeof window !== "undefined") throw new Error("lib/db/auth must not be imported in the browser");

export const SESSION_COOKIE_NAME = "pasari_staff_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type StaffSession = { userId: string; email: string; name: string; role: Role };

const ROLES: readonly Role[] = ["admin", "sales_manager", "sales_rep", "pricing_manager", "finance_manager", "viewer"];

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(":");
  if (!salt || !key) return false;
  const derived = scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  return derived.length === keyBuf.length && timingSafeEqual(derived, keyBuf);
}

function signToken(payload: string): string {
  const secret = dbEnv().sessionSecret;
  if (!secret) throw new Error("SESSION_SECRET belum dikonfigurasi");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(userId: string): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString("base64url");
  const sig = signToken(payload);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): { uid: string; exp: number } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  try {
    const expected = signToken(payload);
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid?: string; exp?: number };
    if (!data.uid || !data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return { uid: data.uid, exp: data.exp };
  } catch {
    return null;
  }
}

export async function setStaffSessionCookie(userId: string): Promise<void> {
  const token = createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearStaffSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/** Resolves the signed-in user AND their active staff role from Postgres. */
export async function getStaffSession(): Promise<StaffSession | null> {
  if (!isDbConfigured()) return null;
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = verifySessionToken(token);
  if (!verified) return null;

  const { rows } = await query<{ user_id: string; role: string; full_name: string; email: string; status: string }>(
    "SELECT user_id, role, full_name, email, status FROM public.staff_profiles WHERE user_id = $1 LIMIT 1",
    [verified.uid]
  );
  if (!rows.length) return null;
  const row = rows[0];
  if (row.status !== "active" || !ROLES.includes(row.role as Role)) return null;
  return { userId: row.user_id, email: row.email, name: row.full_name, role: row.role as Role };
}

export class AuthError extends Error {
  constructor(public code: "unauthenticated" | "forbidden", message: string) {
    super(message);
  }
}

/** Use at the top of every server action / route handler that mutates data. */
export async function requireStaff(permission: Permission): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) throw new AuthError("unauthenticated", "Sesi berakhir. Silakan masuk kembali.");
  if (!hasPermission(session.role, permission)) throw new AuthError("forbidden", `Peran Anda tidak memiliki izin ${permission}.`);
  return session;
}
