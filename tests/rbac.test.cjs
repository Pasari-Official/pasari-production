const test = require('node:test');
const assert = require('node:assert/strict');
const { hasPermission, canOpenPage, permissionForModal } = require('../.test-build/rbac.js');

test('admin has all high-risk operational permissions', () => {
  for (const p of ['price:manage','price:approve','invoice:issue','users:manage','settings:manage']) assert.equal(hasPermission('admin', p), true);
});
test('maker role cannot approve price changes', () => {
  assert.equal(hasPermission('pricing_manager','price:manage'), true);
  assert.equal(hasPermission('pricing_manager','price:approve'), false);
});
test('finance manager can approve and issue invoices but cannot change price book', () => {
  assert.equal(hasPermission('finance_manager','price:approve'), true);
  assert.equal(hasPermission('finance_manager','invoice:issue'), true);
  assert.equal(hasPermission('finance_manager','price:manage'), false);
});
test('sales representative can create quotes and confirm orders but cannot issue invoices', () => {
  assert.equal(hasPermission('sales_rep','quote:create'), true);
  assert.equal(hasPermission('sales_rep','order:confirm'), true);
  assert.equal(hasPermission('sales_rep','invoice:issue'), false);
});
test('viewer can read operational modules but cannot mutate', () => {
  assert.equal(canOpenPage('viewer','Orders'), true);
  assert.equal(canOpenPage('viewer','Price Groups'), true);
  assert.equal(canOpenPage('viewer','Price Approval'), false);
  assert.equal(hasPermission('viewer','export:run'), false);
  assert.equal(hasPermission('viewer','products:manage'), false);
});
test('system administration pages are hidden from non-admin roles', () => {
  assert.equal(canOpenPage('admin','Users & Permissions'), true);
  for (const role of ['sales_rep','sales_manager','pricing_manager','finance_manager','viewer']) assert.equal(canOpenPage(role,'Users & Permissions'), false);
});
test('modal action classifier maps high-risk operations to correct permission', () => {
  assert.equal(permissionForModal('Review approval · APR-1'),'price:approve');
  assert.equal(permissionForModal('Edit kontrak harga'),'price:manage');
  assert.equal(permissionForModal('Buat Invoice'),'invoice:issue');
  assert.equal(permissionForModal('Buat Quotation'),'quote:create');
});
