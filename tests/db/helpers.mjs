import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";

export const IDS = {
  admin: "00000000-0000-0000-0000-0000000000a1",
  finance: "00000000-0000-0000-0000-0000000000f1",
  pricing: "00000000-0000-0000-0000-0000000000b1",
  sales: "00000000-0000-0000-0000-0000000000c1",
  viewer: "00000000-0000-0000-0000-0000000000d1",
  nobody: "00000000-0000-0000-0000-0000000000e1",
};

// Test shim for InsForge's runtime: roles + auth.uid() driven by a session setting.
const SHIM = `
create role anon nologin; create role authenticated nologin; create role project_admin nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
grant usage on schema public to anon, authenticated, project_admin;
grant usage on schema auth to anon, authenticated, project_admin;
grant execute on function auth.uid() to anon, authenticated, project_admin;
alter default privileges in schema public grant all on tables to anon, authenticated, project_admin;
alter default privileges in schema public grant execute on functions to public;
`;

export async function freshDb({ seed = true } = {}) {
  const db = new PGlite();
  await db.exec(SHIM);
  const files = readdirSync("migrations").filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    if (!seed && f.includes("seed_demo")) continue;
    await db.exec(readFileSync(`migrations/${f}`, "utf8"));
  }
  await db.exec(`
    insert into public.staff_profiles (user_id, email, full_name, role) values
      ('${IDS.admin}','admin@pasari.id','Admin','admin'),
      ('${IDS.finance}','fin@pasari.id','Finance','finance_manager'),
      ('${IDS.pricing}','price@pasari.id','Pricing','pricing_manager'),
      ('${IDS.sales}','sales@pasari.id','Sales','sales_rep'),
      ('${IDS.viewer}','view@pasari.id','Viewer','viewer');`);
  return db;
}

/** Run fn with a Postgres role and a simulated JWT subject. */
export async function as(db, role, uid, fn) {
  await db.exec(`select set_config('app.uid', '${uid ?? ""}', false); set role ${role};`);
  try { return await fn(db); } finally { await db.exec("reset role;"); }
}
export const rejects = async (p, re) => {
  let err; try { await p; } catch (e) { err = e; }
  if (!err) throw new Error("expected rejection, got success");
  if (re && !re.test(err.message)) throw new Error(`rejected with unexpected message: ${err.message}`);
  return err;
};
