// Creates (or reactivates) the FIRST staff profile after that person has signed up / been invited in InsForge.
// Usage: INSFORGE_API_KEY=... NEXT_PUBLIC_INSFORGE_URL=... node scripts/bootstrap-admin.mjs \
//          --user-id <auth user uuid> --email you@company.com --name "Nama Lengkap" [--role admin]
import { createAdminClient } from "@insforge/sdk";

const arg = (k) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : undefined; };
const ROLES = ["admin", "sales_manager", "sales_rep", "pricing_manager", "finance_manager", "viewer"];
const userId = arg("user-id"), email = arg("email"), name = arg("name"), role = arg("role") ?? "admin";
const baseUrl = process.env.NEXT_PUBLIC_INSFORGE_URL, apiKey = process.env.INSFORGE_API_KEY;

if (!baseUrl || !apiKey) { console.error("Set NEXT_PUBLIC_INSFORGE_URL and INSFORGE_API_KEY."); process.exit(1); }
if (!/^[0-9a-f-]{36}$/i.test(userId ?? "") || !email?.includes("@") || !name || !ROLES.includes(role)) {
  console.error(`Usage: node scripts/bootstrap-admin.mjs --user-id <uuid> --email <email> --name "<name>" [--role ${ROLES.join("|")}]`);
  process.exit(1);
}
const db = createAdminClient({ baseUrl, apiKey }).database;
const { data, error } = await db.from("staff_profiles")
  .upsert({ user_id: userId, email: email.toLowerCase(), full_name: name, role, status: "active", updated_at: new Date().toISOString() })  // user_id is the primary key, so PostgREST merges on it
  .select("user_id, email, role, status");
if (error) { console.error("Failed:", error.message); process.exit(1); }
console.log("Staff profile ready:", data?.[0]);
