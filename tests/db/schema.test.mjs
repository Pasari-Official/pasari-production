import test from "node:test";
import assert from "node:assert/strict";
import { freshDb, as, rejects, IDS } from "./helpers.mjs";

const db = await freshDb();
const rows = async (sql) => (await db.query(sql)).rows;

test("migrations apply and seed loads", async () => {
  assert.equal((await rows("select count(*)::int n from public.products"))[0].n, 67);
  assert.equal((await rows("select count(*)::int n from public.categories"))[0].n, 11);
  assert.equal((await rows("select count(*)::int n from public.customers"))[0].n, 5);
  const seq = await rows("select nextval(pg_get_serial_sequence('public.products','id'))::int n");
  assert.ok(seq[0].n > 12, "identity sequence moved past seeded ids");
});

test("anon: sees only storefront catalog, no internal data, no writes", async () => {
  await as(db, "anon", null, async () => {
    assert.equal((await rows("select count(*)::int n from public.products"))[0].n, 61);
    assert.equal((await rows("select count(*)::int n from public.categories"))[0].n, 8);
    await rejects(db.query("select * from public.product_internal"), /permission denied/);
    await rejects(db.query("select * from public.customers"), /permission denied/);
    await rejects(db.query("update public.products set price = 1"), /permission denied/);
    await rejects(db.query("insert into public.categories (slug,name) values ('x','x')"), /permission denied/);
    await rejects(db.query("select * from public.store_orders"), /permission denied/);
  });
});

test("authenticated without staff profile sees storefront only (RLS yields no internal rows)", async () => {
  await as(db, "authenticated", IDS.nobody, async () => {
    assert.equal((await rows("select count(*)::int n from public.products"))[0].n, 61);
    assert.equal((await rows("select count(*)::int n from public.product_internal"))[0].n, 0);
    assert.equal((await rows("select count(*)::int n from public.customers"))[0].n, 0);
    assert.equal((await rows("select count(*)::int n from public.staff_profiles"))[0].n, 0);
  });
});

test("staff read access follows the permission matrix; staff cannot write", async () => {
  await as(db, "authenticated", IDS.viewer, async () => {
    assert.equal((await rows("select count(*)::int n from public.products"))[0].n, 67);
    assert.equal((await rows("select count(*)::int n from public.product_internal"))[0].n, 67);
    assert.equal((await rows("select count(*)::int n from public.audit_logs"))[0].n, 0); // no settings:manage
    await rejects(db.query("update public.customers set status = 'Nonaktif'"), /permission denied/);
    await rejects(db.query("insert into public.published_prices (sku, price) values ('PAS-BRS-001', 1)"), /permission denied/);
  });
  await as(db, "authenticated", IDS.pricing, async () => {
    assert.equal((await rows("select count(*)::int n from public.published_prices"))[0].n, 4);
    assert.equal((await rows("select count(*)::int n from public.invoices"))[0].n, 0); // pricing_manager lacks invoice:read -> filtered
  });
});

test("staff can read only their own profile unless users:manage", async () => {
  await as(db, "authenticated", IDS.sales, async () => {
    const r = await rows("select email from public.staff_profiles");
    assert.deepEqual(r.map((x) => x.email), ["sales@pasari.id"]);
  });
  await as(db, "authenticated", IDS.admin, async () => {
    assert.equal((await rows("select count(*)::int n from public.staff_profiles"))[0].n, 5);
  });
});

test("last active Super Admin is protected", async () => {
  await rejects(db.query(`update public.staff_profiles set status='disabled' where user_id='${IDS.admin}'`), /terakhir/);
  await rejects(db.query(`update public.staff_profiles set role='viewer' where user_id='${IDS.admin}'`), /terakhir/);
  await rejects(db.query(`delete from public.staff_profiles where user_id='${IDS.admin}'`), /terakhir/);
  await db.exec(`insert into public.staff_profiles (user_id,email,full_name,role) values ('00000000-0000-0000-0000-0000000000a2','a2@pasari.id','Admin2','admin')`);
  await db.exec(`update public.staff_profiles set status='disabled' where user_id='${IDS.admin}'`); // now allowed
  await db.exec(`update public.staff_profiles set status='active' where user_id='${IDS.admin}'`);
  await db.exec(`delete from public.staff_profiles where user_id='00000000-0000-0000-0000-0000000000a2'`);
});

test("audit_logs is append-only", async () => {
  await db.exec(`select public.write_audit('${IDS.admin}','t','t','1','{}')`);
  await rejects(db.query("update public.audit_logs set action='x'"), /append-only/);
  await rejects(db.query("delete from public.audit_logs"), /append-only/);
});

test("RPCs are not callable by anon/authenticated", async () => {
  await as(db, "authenticated", IDS.admin, async () => {
    await rejects(db.query(`select public.decide_price_change('${IDS.admin}','APR-0001','Disetujui')`), /permission denied/);
    await rejects(db.query(`select public.issue_quote('${IDS.admin}','B2B-00081','{}'::jsonb,'2030-01-01')`), /permission denied/);
    await rejects(db.query(`select public.write_audit('${IDS.admin}','x','x','x')`), /permission denied/);
  });
  await as(db, "anon", null, async () => {
    await rejects(db.query(`select public.create_store_order('{}','{}','cod','[]',0)`), /permission denied/);
  });
});
