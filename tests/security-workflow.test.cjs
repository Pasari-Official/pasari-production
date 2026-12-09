const test = require('node:test');
const assert = require('node:assert/strict');
const { SecureB2BLedger, trustedSnapshot } = require('../.test-build/security-workflow.js');
const sales = { id: 'sales-01', role: 'sales_rep' };
const pricingMaker = { id: 'pricing-01', role: 'pricing_manager' };
const adminMaker = { id: 'admin-01', role: 'admin' };
const finance = { id: 'finance-01', role: 'finance_manager' };
const admin = { id: 'admin-01', role: 'admin' };
const viewer = { id: 'viewer-01', role: 'viewer' };
const customer = { name: 'Koperasi Sejahtera', type: 'Institusi' };
const product = { sku: 'PAS-BRS-001', name: 'Beras Premium', qty: 10, unitPrice: 76500, priceSource: 'Price book', cost: 66500 };
const snapshot = () => trustedSnapshot({ customer: customer.name, customerType: customer.type, priceBookVersion: 'PB-1', pricedAt: '2026-12-08T10:00:00+07:00', lines: [product] });
function ledger() { return new SecureB2BLedger(s => s.lines.every(l => l.unitPrice === 76500)); }

test('RBAC blocks viewer and sales users from price approval and invoice issuance', () => {
  const db = ledger();
  const batch = { approvalId: 'APR-1', submittedAt: '2026-12-08T10:00:00+07:00', values: { 'PAS-BRS-001': 76500 } };
  assert.throws(() => db.submitPriceChange(viewer, batch), /Akses ditolak/);
  db.submitPriceChange(pricingMaker, batch);
  assert.throws(() => db.decidePriceChange(sales, 'APR-1', 'Approved', 1, '2026-12-08T11:00:00+07:00'), /Akses ditolak/);
  assert.throws(() => db.issueInvoice(sales, 'SO-X', 'INV-X', '2026-12-08', '2026-12-20'), /Akses ditolak/);
});

test('maker-checker prevents self approval and approved batch is published only once', () => {
  const db = ledger();
  db.submitPriceChange(adminMaker, { approvalId: 'APR-2', submittedAt: '2026-12-08T10:00:00+07:00', values: { 'PAS-BRS-001': 76500 } });
  assert.throws(() => db.decidePriceChange(adminMaker, 'APR-2', 'Approved', 1, '2026-12-08T11:00:00+07:00'), /pengaju tidak boleh/);
  const approved = db.decidePriceChange(finance, 'APR-2', 'Approved', 1, '2026-12-08T11:00:00+07:00');
  assert.equal(approved.version, 2);
  assert.equal(db.getPriceBook().prices['PAS-BRS-001'], 76500);
  assert.throws(() => db.decidePriceChange(admin, 'APR-2', 'Approved', 1, '2026-12-08T11:01:00+07:00'), /Konflik versi/);
  assert.throws(() => db.decidePriceChange(admin, 'APR-2', 'Approved', 2, '2026-12-08T11:02:00+07:00'), /sudah diproses/);
  assert.equal(db.getPriceBook().version, 1);
});

test('client price manipulation is rejected by authoritative server pricing verifier', () => {
  const db = ledger();
  const manipulated = snapshot();
  manipulated.lines[0].unitPrice = 1;
  manipulated.subtotal = 10;
  assert.throws(() => db.createQuote(sales, 'QT-TAMPER', manipulated, '2026-12-15'), /tidak sesuai hasil pricing engine server/);
});

test('snapshot subtotal tampering and duplicate quote IDs are rejected', () => {
  const db = ledger();
  const bad = snapshot(); bad.subtotal += 100;
  assert.throws(() => db.createQuote(sales, 'QT-BAD', bad, '2026-12-15'), /subtotal tidak cocok/);
  db.createQuote(sales, 'QT-OK', snapshot(), '2026-12-15');
  assert.throws(() => db.createQuote(sales, 'QT-OK', snapshot(), '2026-12-15'), /duplikat/);
});

test('one quotation cannot create two orders; order IDs are unique', () => {
  const db = ledger();
  db.createQuote(sales, 'QT-1', snapshot(), '2026-12-15');
  db.confirmOrder(sales, 'QT-1', 'SO-1', '2026-12-08T11:00:00+07:00');
  assert.throws(() => db.confirmOrder(sales, 'QT-1', 'SO-2', '2026-12-08T11:01:00+07:00'), /sudah dikonversi/);
  assert.throws(() => db.confirmOrder(sales, 'QT-1', 'SO-1', '2026-12-08T11:02:00+07:00'), /order duplikat/);
});

test('invoice issuance is finance-only and idempotently unique per order', () => {
  const db = ledger();
  db.createQuote(sales, 'QT-2', snapshot(), '2026-12-15');
  db.confirmOrder(sales, 'QT-2', 'SO-2', '2026-12-08T11:00:00+07:00');
  assert.throws(() => db.issueInvoice(sales, 'SO-2', 'INV-2', '2026-12-08', '2026-12-20'), /Akses ditolak/);
  db.issueInvoice(finance, 'SO-2', 'INV-2', '2026-12-08', '2026-12-20');
  assert.throws(() => db.issueInvoice(finance, 'SO-2', 'INV-3', '2026-12-08', '2026-12-20'), /Invoice sudah diterbitkan/);
  assert.throws(() => db.issueInvoice(finance, 'SO-2', 'INV-2', '2026-12-08', '2026-12-20'), /invoice duplikat/);
});

test('returned objects cannot mutate ledger records', () => {
  const db = ledger();
  const quote = db.createQuote(sales, 'QT-3', snapshot(), '2026-12-15');
  quote.snapshot.lines[0].unitPrice = 5;
  assert.equal(db.getQuote('QT-3').snapshot.lines[0].unitPrice, 76500);
});
