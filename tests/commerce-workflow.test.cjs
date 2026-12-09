const test = require('node:test');
const assert = require('node:assert/strict');
const workflow = require('../.test-build/commerce-workflow.js');
const pricing = require('../.test-build/pricing.js');
const customer = { name: 'Koperasi Sejahtera Bersama', type: 'Institusi', group: 'Corporate' };
const product = { sku: 'PAS-BRS-001', name: 'Beras Premium', cost: 66500, retail: 74500, wholesale: 71500 };

test('approved price book update flows into checkout calculation', () => {
  const args = { product, customer, qty: 1, rules: [{ name:'Corporate Contract', segment:'Institusi / Corporate', basis:'Harga kontrak', priority:50, status:'Aktif' }], volumeRules:[], contractPrices:{} };
  const oldPrice = pricing.resolveB2BPrice({ ...args, publishedPrice:74500 });
  const approvedPrice = pricing.resolveB2BPrice({ ...args, publishedPrice:76500 });
  assert.equal(oldPrice.unitPrice,74500);
  assert.equal(approvedPrice.unitPrice,76500);
  assert.equal(approvedPrice.source.includes('harga default'),true);
});

test('contract price has precedence and volume discount applies after contract price', () => {
  const result = pricing.resolveB2BPrice({ product, customer:{name:'Dapur Nusantara Group',type:'HORECA',group:'HORECA Gold'}, qty:50, publishedPrice:76500, rules:[{name:'HORECA Gold',segment:'HORECA',basis:'Harga dasar - 6%',priority:30,status:'Aktif'}], volumeRules:[{sku:product.sku,tiers:'10–24 pack: 2% · 25–49: 3,5% · ≥50: 5%',segment:'Grosir / HORECA',status:'Aktif'}], contractPrices:{'Dapur Nusantara Group|PAS-BRS-001':69000} });
  assert.equal(result.listPrice,69000);
  assert.equal(result.volumeDiscount,5);
  assert.equal(result.unitPrice,65550);
  assert.ok(result.warnings.some(w=>w.includes('Margin')));
});

test('price group effective dates are respected', () => {
  const base = { product, customer, qty:1, publishedPrice:74500, volumeRules:[], contractPrices:{}, date:'2026-12-10' };
  const rule = {name:'Promo',segment:'Institusi / Corporate',basis:'Harga dasar - 10%',priority:10,status:'Aktif',validFrom:'2026-12-11',validTo:'2026-12-31'};
  assert.equal(pricing.resolveB2BPrice({...base,rules:[rule]}).unitPrice,74500);
  assert.equal(pricing.resolveB2BPrice({...base,date:'2026-12-12',rules:[rule]}).unitPrice,67050);
});


test('approval publishes the submitted price batch, not later editor changes', () => {
  const submittedValues = { 'PAS-BRS-001': 76000, 'PAS-MNY-002': 36500 };
  const batch = workflow.createPriceApprovalBatch('APR-PRICE-1', submittedValues, { 'PAS-BRS-001':66500, 'PAS-MNY-002':31500 }, '2026-12-08T10:00:00+07:00');
  submittedValues['PAS-BRS-001'] = 99000;
  const published = workflow.publishApprovedPriceBatch({ 'PAS-BRS-001':74500 }, batch);
  assert.equal(published['PAS-BRS-001'],76000);
  assert.equal(published['PAS-MNY-002'],36500);
  assert.throws(()=>workflow.createPriceApprovalBatch('APR-2',{'PAS-BRS-001':60000},{'PAS-BRS-001':66500},'2026-12-08'),/di bawah harga modal/);
});

test('quotation, confirmed order and invoice preserve the exact same immutable price snapshot', () => {
  const snapshot = workflow.createPriceSnapshot({ customer:customer.name, customerType:customer.type, priceBookVersion:'PB-2026-12-08-v2', pricedAt:'2026-12-08T10:00:00+07:00', lines:[{sku:product.sku,name:product.name,qty:10,unitPrice:76500,priceSource:'Price book',cost:66500}] });
  const quote = workflow.issueQuote('QT-TEST-1',snapshot,'2026-12-15');
  const order = workflow.acceptQuote(quote,'SO-TEST-1','2026-12-08T10:15:00+07:00');
  const invoice = workflow.issueInvoice(order,'INV-TEST-1','2026-12-08','2026-12-22');
  assert.equal(snapshot.subtotal,765000);
  assert.equal(quote.snapshot.subtotal,order.snapshot.subtotal);
  assert.equal(order.snapshot.subtotal,invoice.snapshot.subtotal);
  snapshot.lines[0].unitPrice=999999;
  assert.equal(quote.snapshot.lines[0].unitPrice,76500);
  assert.equal(invoice.snapshot.lines[0].unitPrice,76500);
});

test('invalid quantities, expired quotes and cancelled orders are rejected', () => {
  assert.throws(()=>workflow.createPriceSnapshot({customer:'X',customerType:'B2B',priceBookVersion:'PB',pricedAt:'2026-12-08',lines:[{sku:'X',name:'X',qty:0,unitPrice:1,priceSource:'test'}]}),/Kuantitas/);
  const snapshot=workflow.createPriceSnapshot({customer:'X',customerType:'B2B',priceBookVersion:'PB',pricedAt:'2026-12-08T10:00:00+07:00',lines:[{sku:'X',name:'X',qty:1,unitPrice:1,priceSource:'test'}]});
  const quote=workflow.issueQuote('QT-X',snapshot,'2026-12-10');
  assert.throws(()=>workflow.acceptQuote(quote,'SO-X','2026-12-11T10:00:00+07:00'),/kedaluwarsa/);
  const order=workflow.acceptQuote(quote,'SO-X','2026-12-09T10:00:00+07:00');
  assert.throws(()=>workflow.issueInvoice({...order,status:'Cancelled'},'INV-X','2026-12-09','2026-12-20'),/terkonfirmasi/);
});
