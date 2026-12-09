import type { CommercialInvoice, PriceApprovalBatch, PriceSnapshot, Quote, SalesOrder } from './commerce-workflow';
import { createPriceSnapshot, issueQuote, acceptQuote, issueInvoice } from './commerce-workflow';

export type Role = 'sales_rep' | 'sales_manager' | 'pricing_manager' | 'finance_manager' | 'admin' | 'viewer';
export type Actor = { id: string; role: Role };
export type ApprovalRecord = {
  id: string;
  version: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  submittedBy: string;
  submittedAt: string;
  batch: PriceApprovalBatch;
  decidedBy?: string;
  decidedAt?: string;
};

const permissions: Record<Role, string[]> = {
  sales_rep: ['quote:create', 'order:confirm'],
  sales_manager: ['quote:create', 'order:confirm', 'order:read'],
  pricing_manager: ['price:submit', 'price:read'],
  finance_manager: ['price:approve', 'invoice:issue', 'invoice:read', 'order:read'],
  admin: ['price:submit', 'price:approve', 'quote:create', 'order:confirm', 'order:read', 'invoice:issue', 'invoice:read'],
  viewer: ['order:read', 'invoice:read', 'price:read'],
};

function authorize(actor: Actor, permission: string): void {
  if (!actor?.id?.trim() || !permissions[actor.role]?.includes(permission)) {
    throw new Error(`Akses ditolak: ${actor?.role ?? 'unknown'} tidak memiliki izin ${permission}`);
  }
}
function clone<T>(value: T): T { return structuredClone(value); }
function assertUnique(map: Map<string, unknown>, key: string, label: string): void {
  if (map.has(key)) throw new Error(`${label} duplikat: ${key}`);
}
function assertSnapshot(snapshot: PriceSnapshot): void {
  if (!snapshot || !Array.isArray(snapshot.lines) || snapshot.lines.length === 0) throw new Error('Snapshot transaksi tidak valid');
  let subtotal = 0;
  for (const line of snapshot.lines) {
    if (!line.sku || !line.name || !Number.isInteger(line.qty) || line.qty <= 0 || !Number.isFinite(line.unitPrice) || line.unitPrice <= 0) throw new Error('Snapshot berisi item atau harga tidak valid');
    subtotal += line.qty * line.unitPrice;
  }
  if (!Number.isSafeInteger(subtotal) || subtotal !== snapshot.subtotal) throw new Error('Integritas snapshot gagal: subtotal tidak cocok');
}

/** In-memory security model for tests and UI simulation. Production must move these checks into atomic server transactions. */
export class SecureB2BLedger {
  private approvals = new Map<string, ApprovalRecord>();
  private quotes = new Map<string, Quote>();
  private orders = new Map<string, SalesOrder>();
  private invoices = new Map<string, CommercialInvoice>();
  private invoiceByOrder = new Map<string, string>();
  private publishedPrices: Record<string, number> = {};
  private priceVersion = 0;
  constructor(private readonly verifyAuthoritativePrice: (snapshot: PriceSnapshot) => boolean) {}

  submitPriceChange(actor: Actor, batch: PriceApprovalBatch): ApprovalRecord {
    authorize(actor, 'price:submit');
    assertUnique(this.approvals, batch.approvalId, 'ID approval');
    if (!batch.values || Object.keys(batch.values).length === 0) throw new Error('Batch harga kosong');
    for (const [sku, price] of Object.entries(batch.values)) if (!sku.trim() || !Number.isSafeInteger(price) || price <= 0) throw new Error(`Harga ${sku} tidak valid`);
    const record: ApprovalRecord = { id: batch.approvalId, version: 1, status: 'Pending', submittedBy: actor.id, submittedAt: batch.submittedAt, batch: clone(batch) };
    this.approvals.set(record.id, record);
    return clone(record);
  }

  decidePriceChange(actor: Actor, approvalId: string, decision: 'Approved' | 'Rejected', expectedVersion: number, decidedAt: string): ApprovalRecord {
    authorize(actor, 'price:approve');
    const current = this.approvals.get(approvalId);
    if (!current) throw new Error('Approval tidak ditemukan');
    if (current.version !== expectedVersion) throw new Error('Konflik versi approval: data sudah berubah, muat ulang');
    if (current.status !== 'Pending') throw new Error('Approval sudah diproses; keputusan kedua ditolak');
    if (current.submittedBy === actor.id) throw new Error('Maker-checker: pengaju tidak boleh menyetujui atau menolak pengajuannya sendiri');
    const next: ApprovalRecord = { ...current, version: current.version + 1, status: decision, decidedBy: actor.id, decidedAt };
    if (decision === 'Approved') {
      this.publishedPrices = { ...this.publishedPrices, ...clone(current.batch.values) };
      this.priceVersion += 1;
    }
    this.approvals.set(approvalId, next);
    return clone(next);
  }

  getPriceBook(): { version: number; prices: Record<string, number> } { return { version: this.priceVersion, prices: { ...this.publishedPrices } }; }

  createQuote(actor: Actor, id: string, snapshot: PriceSnapshot, validUntil: string): Quote {
    authorize(actor, 'quote:create');
    assertUnique(this.quotes, id, 'Nomor quotation');
    assertSnapshot(snapshot);
    if (!this.verifyAuthoritativePrice(clone(snapshot))) throw new Error('Harga ditolak: tidak sesuai hasil pricing engine server');
    const quote = issueQuote(id, snapshot, validUntil);
    this.quotes.set(id, clone(quote));
    return clone(quote);
  }

  confirmOrder(actor: Actor, quoteId: string, orderId: string, acceptedAt: string): SalesOrder {
    authorize(actor, 'order:confirm');
    assertUnique(this.orders, orderId, 'Nomor order');
    const quote = this.quotes.get(quoteId);
    if (!quote) throw new Error('Quotation tidak ditemukan');
    if ([...this.orders.values()].some(order => order.quoteId === quoteId)) throw new Error('Quotation sudah dikonversi menjadi order');
    const order = acceptQuote(quote, orderId, acceptedAt);
    this.quotes.set(quoteId, { ...quote, status: 'Accepted' });
    this.orders.set(orderId, clone(order));
    return clone(order);
  }

  issueInvoice(actor: Actor, orderId: string, invoiceId: string, issuedAt: string, dueAt: string): CommercialInvoice {
    authorize(actor, 'invoice:issue');
    assertUnique(this.invoices, invoiceId, 'Nomor invoice');
    const order = this.orders.get(orderId);
    if (!order) throw new Error('Order tidak ditemukan');
    if (this.invoiceByOrder.has(orderId)) throw new Error(`Invoice sudah diterbitkan untuk order ${orderId}: ${this.invoiceByOrder.get(orderId)}`);
    const invoice = issueInvoice(order, invoiceId, issuedAt, dueAt);
    this.invoices.set(invoiceId, clone(invoice));
    this.invoiceByOrder.set(orderId, invoiceId);
    return clone(invoice);
  }

  getApproval(id: string): ApprovalRecord | undefined { const item = this.approvals.get(id); return item ? clone(item) : undefined; }
  getQuote(id: string): Quote | undefined { const item = this.quotes.get(id); return item ? clone(item) : undefined; }
  getOrder(id: string): SalesOrder | undefined { const item = this.orders.get(id); return item ? clone(item) : undefined; }
  getInvoice(id: string): CommercialInvoice | undefined { const item = this.invoices.get(id); return item ? clone(item) : undefined; }
}

export function trustedSnapshot(input: { customer: string; customerType: string; priceBookVersion: string; pricedAt: string; lines: PriceSnapshot['lines'] }): PriceSnapshot {
  return createPriceSnapshot(input);
}
