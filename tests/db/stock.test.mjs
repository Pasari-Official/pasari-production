import test from "node:test";
import assert from "node:assert/strict";
import { freshDb, as, rejects, IDS } from "./helpers.mjs";

const db = await freshDb();
const q = async (sql, params) => (await db.query(sql, params)).rows;
const J = JSON.stringify;
const plus = (d) => new Date(Date.now() + 7 * 3600e3 + d * 864e5).toISOString().slice(0, 10);
const customer = { name: "Nadia Putri", phone: "+6281234567890", email: "", province: "DKI Jakarta", city: "Jakarta Pusat", district: "Tanah Abang", village: "Karet Tengsin", postalCode: "10220", address: "Jl. Contoh No. 1 RT 07" };
const delivery = { type: "scheduled", date: plus(1), slot: "08.00–10.00" };
const order = (items, pay = "transfer") => q(`select public.create_store_order($1::jsonb,$2::jsonb,$3,$4::jsonb,12000) r`, [J(customer), J(delivery), pay, J(items)]).then((r) => r[0].r);
const stock = async (id) => (await q("select stock from public.product_internal where product_id=$1", [id]))[0].stock;
const ledger = (ref) => q("select product_id, delta, reason from public.stock_movements where ref=$1 order by id", [ref]);
const [A, B] = (await q("select id from public.products where storefront_visible order by id limit 2")).map((r) => r.id);
const setStock = (id, n) => db.exec(`update public.product_internal set stock=${n} where product_id=${id}`);

test("checkout reserves stock atomically and writes the ledger", async () => {
  await setStock(A, 10); await setStock(B, 5);
  const o = await order([{ id: A, qty: 3 }, { id: B, qty: 2 }]);
  assert.equal(await stock(A), 7); assert.equal(await stock(B), 3);
  assert.deepEqual((await ledger(o.ref)).map((l) => [l.product_id, l.delta, l.reason]), [[A, -3, "order"], [B, -2, "order"]]);
  assert.ok(o.reservedUntil, "online payment holds stock for a limited time");
  const cod = await order([{ id: A, qty: 1 }], "cod");
  assert.equal(cod.reservedUntil, null); assert.equal(await stock(A), 6);
});

test("insufficient stock is all-or-nothing, with a machine-readable message and no ref gap", async () => {
  await setStock(A, 10); await setStock(B, 1);
  const before = { a: await stock(A), b: await stock(B), orders: (await q("select count(*)::int n from public.store_orders"))[0].n, mv: (await q("select count(*)::int n from public.stock_movements"))[0].n };
  const err = await rejects(order([{ id: A, qty: 2 }, { id: B, qty: 2 }]), /tidak mencukupi/);
  assert.match(err.message, /\[pid=\d+;avail=1\]/);
  assert.equal(await stock(A), before.a); assert.equal(await stock(B), before.b);                       // line A untouched
  assert.equal((await q("select count(*)::int n from public.store_orders"))[0].n, before.orders);
  assert.equal((await q("select count(*)::int n from public.stock_movements"))[0].n, before.mv);
  const next = await order([{ id: A, qty: 1 }]);                                                          // ref sequence unaffected by the failure
  const prev = (await q("select ref from public.store_orders order by created_at desc, ref desc offset 1 limit 1"))[0].ref;
  assert.equal(Number(next.ref.slice(-3)) - Number(prev.slice(-3)), 1);
});

test("exact boundary: can buy the last unit, then it is sold out; no oversell", async () => {
  await setStock(A, 3);
  await order([{ id: A, qty: 2 }]); await order([{ id: A, qty: 1 }]);
  assert.equal(await stock(A), 0);
  await rejects(order([{ id: A, qty: 1 }]), /tersisa 0/);
  assert.equal(await stock(A), 0);
  await rejects(db.exec(`update public.product_internal set stock = -1 where product_id=${A}`), /check/);   // DB-level floor
});

test("strict default: a new product with no stock set cannot be ordered", async () => {
  const cat = (await q("select id from public.categories where storefront_visible limit 1"))[0].id;
  const p = (await q(`insert into public.products (sku, slug, name, category_id, unit, price) values ('PSR-NEW','baru','Baru',${cat},'kg',5000) returning id`))[0];
  assert.equal(await stock(p.id), 0);                                                                      // trigger created the inventory row
  await rejects(order([{ id: p.id, qty: 1 }]), /tersisa 0/);
});

test("cancel restores stock exactly once and is permission/status guarded", async () => {
  await setStock(A, 20);
  const o = await order([{ id: A, qty: 4 }]);
  await rejects(q(`select * from public.cancel_store_order($1,$2,'salah pesan')`, [IDS.pricing, o.ref]), /izin order:confirm/);
  await rejects(q(`select * from public.cancel_store_order($1,$2,'x')`, [IDS.sales, o.ref]), /Alasan/);
  const c = (await q(`select * from public.cancel_store_order($1,$2,'Pelanggan membatalkan')`, [IDS.sales, o.ref]))[0];
  assert.equal(c.status, "Dibatalkan"); assert.equal(await stock(A), 20);
  assert.deepEqual((await ledger(o.ref)).map((l) => [l.delta, l.reason]), [[-4, "order"], [4, "cancel"]]);
  await rejects(q(`select * from public.cancel_store_order($1,$2,'sekali lagi')`, [IDS.sales, o.ref]), /sudah dibatalkan/);
  assert.equal(await stock(A), 20, "second cancel must not restore again");
  const shipped = await order([{ id: A, qty: 1 }]);
  await db.exec(`update public.store_orders set status='Dalam pengiriman' where ref='${shipped.ref}'`);
  await rejects(q(`select * from public.cancel_store_order($1,$2,'terlambat')`, [IDS.sales, shipped.ref]), /tidak dapat dibatalkan/);
});

test("ledger unique index blocks a double release even if the status guard were bypassed", async () => {
  await setStock(A, 20);
  const o = await order([{ id: A, qty: 2 }]);
  await db.exec(`select public._move_stock(${A}, 2, 'cancel', '${o.ref}', null, null)`);
  await rejects(db.query(`select public._move_stock(${A}, 2, 'cancel', '${o.ref}', null, null)`), /duplicate key|unique/);
});

test("unpaid online orders expire after the window and free stock; paid/COD orders do not", async () => {
  await setStock(A, 10);
  const unpaid = await order([{ id: A, qty: 3 }]);
  const paid = await order([{ id: A, qty: 2 }]);
  const cod = await order([{ id: A, qty: 1 }], "cod");
  await rejects(q(`select * from public.mark_store_order_paid($1,$2)`, [IDS.sales, paid.ref]), /izin invoice:issue/);
  const p = (await q(`select * from public.mark_store_order_paid($1,$2)`, [IDS.finance, paid.ref]))[0];
  assert.equal(p.status, "Perlu diproses"); assert.equal(p.reserved_until, null);
  assert.equal(await stock(A), 4);
  await db.exec(`update public.store_orders set reserved_until = now() - interval '1 minute' where ref in ('${unpaid.ref}','${cod.ref}')`);
  assert.equal((await q("select public.expire_store_reservations() n"))[0].n, 1);
  assert.equal(await stock(A), 7);                                                                         // only the unpaid 3 returned
  const status = Object.fromEntries((await q("select ref,status from public.store_orders where ref = any($1)", [[unpaid.ref, paid.ref, cod.ref]])).map((r) => [r.ref, r.status]));
  assert.deepEqual([status[unpaid.ref], status[paid.ref], status[cod.ref]], ["Dibatalkan", "Perlu diproses", "Perlu diproses"]);
  assert.deepEqual((await ledger(unpaid.ref)).map((l) => l.reason), ["order", "expire"]);
  await rejects(q(`select * from public.mark_store_order_paid($1,$2)`, [IDS.finance, unpaid.ref]), /sudah dibatalkan/);
  assert.equal((await q("select public.expire_store_reservations() n"))[0].n, 0);                          // idempotent
});

test("checkout itself sweeps expired holds so the stock is sellable again", async () => {
  await setStock(B, 2);
  const hold = await order([{ id: B, qty: 2 }]);
  await rejects(order([{ id: B, qty: 1 }]), /tersisa 0/);
  await db.exec(`update public.store_orders set reserved_until = now() - interval '1 second' where ref='${hold.ref}'`);
  const o = await order([{ id: B, qty: 2 }]);                                                              // sweeps, then succeeds
  assert.ok(o.ref); assert.equal(await stock(B), 0);
  assert.equal((await q("select status from public.store_orders where ref=$1", [hold.ref]))[0].status, "Dibatalkan");
});

test("manual stock adjustment: admin only, reason required, never negative, ledgered", async () => {
  await setStock(A, 5);
  await rejects(q(`select public.adjust_stock($1,$2,10,'stok opname')`, [IDS.sales, A]), /izin inventory:manage/);
  await rejects(q(`select public.adjust_stock($1,$2,10,'')`, [IDS.admin, A]), /Catatan/);
  await rejects(q(`select public.adjust_stock($1,$2,0,'nol')`, [IDS.admin, A]), /tidak valid/);
  await rejects(q(`select public.adjust_stock($1,$2,-6,'barang rusak')`, [IDS.admin, A]), /negatif/);
  assert.equal((await q(`select public.adjust_stock($1,$2,15,'stok opname') n`, [IDS.admin, A]))[0].n, 20);
  assert.equal((await q(`select public.adjust_stock($1,$2,-4,'barang rusak') n`, [IDS.admin, A]))[0].n, 16);
  const mv = await q("select delta, reason, note from public.stock_movements where product_id=$1 and reason='adjust' order by id", [A]);
  assert.deepEqual(mv.map((m) => m.delta), [15, -4]);
  await rejects(db.query("update public.stock_movements set delta = 1"), /append-only/);
  await rejects(db.query("delete from public.stock_movements"), /append-only/);
});

test("ledger reconciles with on-hand stock after a mixed sequence of operations", async () => {
  const d = await freshDb();                                    // seed leaves every storefront product at 100
  const run = (sql, p) => d.query(sql, p).then((r) => r.rows);
  const mk = (items, pay = "transfer") => run(`select public.create_store_order($1::jsonb,$2::jsonb,$3,$4::jsonb,12000) r`, [J(customer), J(delivery), pay, J(items)]).then((r) => r[0].r);
  const baseline = Object.fromEntries((await run("select product_id, stock from public.product_internal")).map((r) => [r.product_id, r.stock]));
  const o1 = await mk([{ id: A, qty: 7 }, { id: B, qty: 3 }]);
  await mk([{ id: A, qty: 5 }], "cod");
  const o3 = await mk([{ id: B, qty: 4 }]);
  await run(`select * from public.cancel_store_order($1,$2,'batal')`, [IDS.sales, o1.ref]);
  await run(`select public.adjust_stock($1,$2,-9,'rusak')`, [IDS.admin, A]);
  await d.exec(`update public.store_orders set reserved_until = now() - interval '1 second' where ref='${o3.ref}'`);
  await run("select public.expire_store_reservations()");
  const rows = await run(`select i.product_id, i.stock, coalesce(sum(m.delta),0)::int moved from public.product_internal i
                          left join public.stock_movements m on m.product_id=i.product_id group by i.product_id, i.stock`);
  for (const r of rows) assert.equal(r.stock, baseline[r.product_id] + r.moved, `product ${r.product_id}: stock must equal baseline + ledger`);
  const a = rows.find((r) => r.product_id === A), b = rows.find((r) => r.product_id === B);
  assert.equal(a.stock, 100 - 7 - 5 + 7 - 9); assert.equal(b.stock, 100 - 3 - 4 + 3 + 4);
});

test("storefront_stock: public, capped, only sellable products, no internals", async () => {
  await setStock(A, 500); await setStock(B, 0);
  const total = (await q("select count(*)::int n from public.products where active and storefront_visible"))[0].n;
  await as(db, "anon", null, async () => {
    const r = await q("select * from public.storefront_stock()");
    assert.equal(r.length, total);
    assert.equal(r.find((x) => x.product_id === A).available, 99);
    assert.equal(r.find((x) => x.product_id === B).available, 0);
    assert.ok(Object.keys(r[0]).every((k) => ["product_id", "available"].includes(k)));
    await rejects(db.query("select * from public.stock_movements"), /permission denied/);
    await rejects(db.query(`select public.adjust_stock('${IDS.admin}',${A},1,'abc')`), /permission denied/);
    await rejects(db.query(`select public.expire_store_reservations()`), /permission denied/);
    await rejects(db.query(`select public.cancel_store_order('${IDS.admin}','x','abc')`), /permission denied/);
  });
  await db.exec(`update public.products set active=false where id=${A}`);
  await as(db, "anon", null, async () => assert.equal((await q("select * from public.storefront_stock()")).length, total - 1));
  await db.exec(`update public.products set active=true where id=${A}`);
  await as(db, "authenticated", IDS.viewer, async () => assert.ok((await q("select * from public.stock_movements")).length > 0));   // inventory:read
  await as(db, "authenticated", IDS.finance, async () => assert.equal((await q("select * from public.stock_movements")).length, 0));  // no inventory:read
});
