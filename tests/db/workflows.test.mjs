import test from "node:test";
import assert from "node:assert/strict";
import { freshDb, as, rejects, IDS } from "./helpers.mjs";

const db = await freshDb();
const q = async (sql, params) => (await db.query(sql, params)).rows;
const J = (o) => JSON.stringify(o);
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const plus = (d) => new Date(Date.now() + 7 * 3600e3 + d * 864e5).toISOString().slice(0, 10);

const submit = (actor, kind, payload, scope = "x") =>
  q(`select * from public.submit_price_change($1,$2,'t',$3,'',$4::jsonb)`, [actor, kind, scope, J(payload)]).then((r) => r[0]);
const decide = (actor, id, d, v = null) => q(`select * from public.decide_price_change($1,$2,$3,null,$4)`, [actor, id, d, v]).then((r) => r[0]);

test("price approval: maker-checker, permission, version, apply on approve", async () => {
  const req = await submit(IDS.pricing, "daily_price", { values: { "PAS-BRS-001": 76000, "PAS-MNY-002": 36500 } });
  assert.match(req.id, /^APR-\d{4}$/);
  assert.equal(req.status, "Menunggu");
  await rejects(decide(IDS.pricing, req.id, "Disetujui"), /izin price:approve/);          // pricing_manager cannot approve
  await rejects(decide(IDS.sales, req.id, "Disetujui"), /izin price:approve/);
  await db.exec(`update public.staff_profiles set role='finance_manager' where user_id='${IDS.finance}'`);
  await rejects(decide(IDS.finance, req.id, "Disetujui", 99), /Versi permintaan/);        // stale version
  // admin has price:approve but must still pass maker-checker when admin is the submitter
  const own = await submit(IDS.admin, "daily_price", { values: { "PAS-GUL-003": 18000 } });
  await rejects(decide(IDS.admin, own.id, "Disetujui"), /Maker-checker/);
  const ok = await decide(IDS.finance, req.id, "Disetujui", 1);
  assert.equal(ok.status, "Disetujui"); assert.equal(ok.version, 2); assert.equal(ok.decided_by, IDS.finance);
  const prices = Object.fromEntries((await q("select sku, price from public.published_prices")).map((r) => [r.sku, r.price]));
  assert.equal(prices["PAS-BRS-001"], 76000); assert.equal(prices["PAS-MNY-002"], 36500); assert.equal(prices["PAS-GUL-003"], 17900);
  await rejects(decide(IDS.finance, req.id, "Ditolak"), /sudah diputuskan/);               // no double decision
  // admin (different actor) can decide someone else's request
  assert.equal((await decide(IDS.admin, (await submit(IDS.pricing, "daily_price", { values: { "PAS-GUL-003": 18100 } })).id, "Disetujui")).status, "Disetujui");
});

test("price approval: below-cost price is rejected atomically; rejection applies nothing", async () => {
  const bad = await submit(IDS.pricing, "daily_price", { values: { "PAS-TLR-004": 30500, "PAS-BRS-001": 60000 } }); // BRS cost 66500
  await rejects(decide(IDS.finance, bad.id, "Disetujui"), /di bawah harga modal/);
  assert.equal((await q("select price from public.published_prices where sku='PAS-TLR-004'"))[0].price, 29900); // rolled back
  assert.equal((await q("select status from public.price_change_requests where id=$1", [bad.id]))[0].status, "Menunggu");
  const rej = await decide(IDS.finance, bad.id, "Ditolak");
  assert.equal(rej.status, "Ditolak");
});

test("contract price and rule approvals", async () => {
  const c = await submit(IDS.pricing, "contract_price", { customer_code: "B2B-00079", sku: "PAS-BRS-001", price: 70000 });
  await decide(IDS.finance, c.id, "Disetujui");
  assert.equal((await q(`select price from public.contract_prices cp join public.customers c on c.id=cp.customer_id where c.code='B2B-00079' and cp.sku='PAS-BRS-001'`))[0].price, 70000);
  const below = await submit(IDS.pricing, "contract_price", { customer_code: "B2B-00079", sku: "PAS-BRS-001", price: 1000 });
  await rejects(decide(IDS.finance, below.id, "Disetujui"), /di bawah harga modal/);
  const rule = (await q(`insert into public.price_rules (name, segment, basis, priority, status) values ('Promo HORECA Desember','HORECA','Harga dasar - 5%',40,'Draft') returning id`))[0];
  const r = await submit(IDS.pricing, "price_rule", { rule_id: rule.id });
  assert.equal((await q("select status from public.price_rules where id=$1", [rule.id]))[0].status, "Draft");
  await decide(IDS.finance, r.id, "Disetujui");
  assert.equal((await q("select status from public.price_rules where id=$1", [rule.id]))[0].status, "Aktif");
  const rule2 = (await q(`insert into public.price_rules (name, segment, basis, priority) values ('Ditolak','HORECA','Harga dasar - 9%',41) returning id`))[0];
  await decide(IDS.finance, (await submit(IDS.pricing, "price_rule", { rule_id: rule2.id })).id, "Ditolak");
  assert.equal((await q("select status from public.price_rules where id=$1", [rule2.id]))[0].status, "Ditolak");
});

const snapshot = (lines, customer = "Dapur Nusantara Group") => ({
  customer, customerType: "HORECA", priceBookVersion: "PB-2026-12-08", pricedAt: new Date().toISOString(), currency: "IDR",
  lines, subtotal: lines.reduce((s, l) => s + l.qty * l.unitPrice, 0),
});
const quote = (actor, snap, code = "B2B-00081", valid = plus(7)) => q(`select * from public.issue_quote($1,$2,$3::jsonb,$4)`, [actor, code, J(snap), valid]).then((r) => r[0]);

test("quote -> order -> invoice chain with validation and counters", async () => {
  const good = snapshot([{ sku: "PAS-BRS-001", name: "Beras", qty: 10, unitPrice: 73000, priceSource: "Kontrak" }]);
  await rejects(quote(IDS.viewer, good), /izin quote:create/);
  await rejects(quote(IDS.sales, snapshot([{ sku: "PAS-BRS-001", name: "Beras", qty: 10, unitPrice: 67000, priceSource: "x" }])), /Margin/);   // cost 66500 -> <8%
  await rejects(quote(IDS.sales, { ...good, subtotal: 1 }), /Subtotal/);
  await rejects(quote(IDS.sales, snapshot([{ sku: "PAS-BRS-001", name: "Beras", qty: 1.5, unitPrice: 73000, priceSource: "x" }])), /Kuantitas/);
  await rejects(quote(IDS.sales, snapshot([{ sku: "NOPE", name: "x", qty: 1, unitPrice: 5, priceSource: "x" }])), /tidak ditemukan/);
  await rejects(quote(IDS.sales, good, "B2B-00081", plus(-1)), /Masa berlaku/);
  await rejects(quote(IDS.sales, { ...good, customer: "Orang Lain" }), /tidak sesuai/);
  const qt = await quote(IDS.sales, good);
  assert.match(qt.id, /^QT\/PAS\/\d{4}\/\d{5}$/); assert.equal(qt.status, "Issued"); assert.equal(Number(qt.subtotal), 730000);

  await rejects(q(`select * from public.accept_quote($1,$2)`, [IDS.pricing, qt.id]), /izin order:confirm/);
  const before = (await q("select orders_count, receivable from public.customers where code='B2B-00081'"))[0];
  const so = (await q(`select * from public.accept_quote($1,$2)`, [IDS.sales, qt.id]))[0];
  assert.match(so.id, /^SO\/PAS\/\d{4}\/\d{5}$/); assert.equal(so.status, "Confirmed");
  assert.equal((await q("select status from public.quotes where id=$1", [qt.id]))[0].status, "Accepted");
  await rejects(q(`select * from public.accept_quote($1,$2)`, [IDS.sales, qt.id]), /berstatus Issued/);   // no double confirm
  assert.equal((await q("select orders_count from public.customers where code='B2B-00081'"))[0].orders_count, before.orders_count + 1);

  await rejects(q(`select * from public.issue_invoice($1,$2,$3)`, [IDS.sales, so.id, plus(14)]), /izin invoice:issue/);
  await rejects(q(`select * from public.issue_invoice($1,$2,$3)`, [IDS.finance, so.id, plus(-1)]), /jatuh tempo/);
  const inv = (await q(`select * from public.issue_invoice($1,$2,$3)`, [IDS.finance, so.id, plus(14)]))[0];
  assert.match(inv.id, /^INV\/PAS\/\d{4}\/\d{5}$/); assert.equal(inv.status, "Issued");
  await rejects(q(`select * from public.issue_invoice($1,$2,$3)`, [IDS.finance, so.id, plus(14)]), /duplicate key|unique/);   // one invoice per order
  assert.equal(Number((await q("select receivable from public.customers where code='B2B-00081'"))[0].receivable), Number(before.receivable) + 730000);
  await rejects(db.query(`update public.quotes set subtotal = 1 where id='${qt.id}'`), /Snapshot/);          // immutable
  const audit = await q("select action from public.audit_logs where action in ('quote.issue','order.confirm','invoice.issue') order by id");
  assert.deepEqual(audit.map((a) => a.action), ["quote.issue", "order.confirm", "invoice.issue"]);
});

test("expired quotation cannot be confirmed", async () => {
  const qt = await quote(IDS.sales, snapshot([{ sku: "PAS-MNY-002", name: "Minyak", qty: 5, unitPrice: 35000, priceSource: "x" }]), "B2B-00081", today());
  await db.exec(`update public.quotes set valid_until = '${plus(-1)}' where id='${qt.id}'`);
  await rejects(q(`select * from public.accept_quote($1,$2)`, [IDS.sales, qt.id]), /kedaluwarsa/);
});

const customer = { name: "Nadia Putri", phone: "081234567890", email: "n@x.id", province: "DKI Jakarta", city: "Jakarta Pusat", district: "Tanah Abang", village: "Karet Tengsin", postalCode: "10220", address: "Jl. Contoh No. 1 RT 07 RW 07" };
const delivery = { type: "scheduled", date: plus(1), slot: "08.00 - 10.00" };
const order = (items, pay = "transfer", c = customer) => q(`select public.create_store_order($1::jsonb,$2::jsonb,$3,$4::jsonb,12000) r`, [J(c), J(delivery), pay, J(items)]).then((r) => r[0].r);

test("store order: server-side pricing, validation, status by payment", async () => {
  const [p1, p2] = await q("select id, price from public.products where storefront_visible order by id limit 2");
  const res = await order([{ id: p1.id, qty: 2 }, { id: p2.id, qty: 1 }]);
  assert.match(res.ref, /^PSR-\d{4}-\d{4}-\d{3}$/);
  assert.equal(res.subtotal, p1.price * 2 + p2.price); assert.equal(res.total, res.subtotal + 12000);
  const row = (await q("select status, total from public.store_orders where ref=$1", [res.ref]))[0];
  assert.equal(row.status, "Menunggu pembayaran"); assert.equal(row.total, res.total);
  assert.equal((await q("select count(*)::int n from public.store_order_items where order_id=(select id from public.store_orders where ref=$1)", [res.ref]))[0].n, 2);
  assert.equal((await order([{ id: p1.id, qty: 1 }], "cod")).ref.slice(-3), "002");
  assert.equal((await q("select status from public.store_orders where ref=$1", ["PSR-" + res.ref.slice(4, 13) + "-002"]))[0].status, "Perlu diproses");

  await rejects(order([]), /Keranjang kosong/);
  await rejects(order([{ id: p1.id, qty: 0 }]), /Kuantitas/);
  await rejects(order([{ id: p1.id, qty: 100 }]), /Kuantitas/);
  await rejects(order([{ id: 999999, qty: 1 }]), /tidak tersedia/);
  await rejects(order([{ id: p1.id, qty: 1 }, { id: p1.id, qty: 2 }]), /duplikat/);
  const b2b = (await q("select id from public.products where not storefront_visible limit 1"))[0];
  await rejects(order([{ id: b2b.id, qty: 1 }]), /tidak tersedia/);                 // B2B-only product cannot be bought on storefront
  await rejects(order([{ id: p1.id, qty: 1 }], "transfer", { ...customer, phone: "abc" }), /phone/);
  await rejects(order([{ id: p1.id, qty: 1 }], "transfer", { ...customer, postalCode: "12" }), /postal_code/);
  await rejects(order([{ id: p1.id, qty: 1 }], "bitcoin"), /payment_method/);
  const failedCount = (await q("select count(*)::int n from public.store_orders"))[0].n;
  assert.equal(failedCount, 2, "failed attempts leave no partial orders");
});

test("deactivated product cannot be ordered", async () => {
  const p = (await q("select id from public.products where storefront_visible order by id desc limit 1"))[0];
  await db.exec(`update public.products set active=false where id=${p.id}`);
  await rejects(order([{ id: p.id, qty: 1 }]), /tidak tersedia/);
  await db.exec(`update public.products set active=true where id=${p.id}`);
});

test("staff with orders:read can read store orders; anon cannot", async () => {
  await as(db, "authenticated", IDS.sales, async () => assert.ok((await q("select * from public.store_orders")).length >= 2));
  await as(db, "authenticated", IDS.pricing, async () => assert.equal((await q("select * from public.store_orders")).length, 0));
});
