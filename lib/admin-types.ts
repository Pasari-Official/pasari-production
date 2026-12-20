export type AdminProduct = { sku: string; name: string; cat: string; unit: string; cost: number; retail: number; wholesale: number; stock: number; status: string };
export type AdminCustomer = { name: string; code: string; type: string; group: string; orders: number; receivable: number; status: string };
export type AdminOrder = { id: string; customer: string; channel: string; date: string; total: number; status: string; pay: string };
export type AdminPriceRule = { name: string; segment: string; basis: string; priority: number; period: string; status: string; validFrom?: string; validTo?: string };
export type AdminVolumeRule = { sku: string; product: string; tiers: string; segment: string; status: string };
export type AdminApproval = { id: string; title: string; scope: string; owner: string; ownerId: string; date: string; decidedAt?: string; risk: string; status: string; kind: string; version: number; note?: string; details?: string };
export type AdminAuditLog = { id: number; at: string; actorRole: string; action: string; entity: string; entityId: string; detail: string };

export type AdminData = {
  products: AdminProduct[];
  customers: AdminCustomer[];
  orders: AdminOrder[];
  publishedPrices: Record<string, number>;
  contractPrices: Record<string, number>; // "Customer name|SKU" -> price (matches lib/pricing.ts)
  priceRules: AdminPriceRule[];
  volumeRules: AdminVolumeRule[];
  approvals: AdminApproval[];
  auditLogs?: AdminAuditLog[];
};

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

export type AdminSession = { userId: string; name: string; email: string; role: import("./rbac").Role };
