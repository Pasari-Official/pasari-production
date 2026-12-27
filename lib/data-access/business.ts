import type {
  Business,
  BusinessDashboardSummary,
  BusinessRole,
} from "../business/types.ts";
import {
  MOCK_APPROVALS,
  MOCK_BRANCHES,
  MOCK_BUSINESSES,
  MOCK_CREDIT_LIMITS,
  MOCK_INVOICES,
  MOCK_MEMBERS,
  MOCK_NOTIFICATIONS,
  MOCK_ORDERS,
  MOCK_SHOPPING_LISTS,
} from "../mock-data/business.ts";

const USE_MOCK = true;

export const ROLE_LABELS: Record<BusinessRole, string> = {
  owner: "Owner",
  purchaser: "Purchaser",
  approver: "Approver",
  finance: "Finance",
};

export const ROLE_PERMISSIONS: Record<
  BusinessRole,
  {
    canCreateOrder: boolean;
    canApproveOrder: boolean;
    canPayInvoice: boolean;
    canManageSettings: boolean;
  }
> = {
  owner: {
    canCreateOrder: true,
    canApproveOrder: true,
    canPayInvoice: true,
    canManageSettings: true,
  },
  purchaser: {
    canCreateOrder: true,
    canApproveOrder: false,
    canPayInvoice: false,
    canManageSettings: false,
  },
  approver: {
    canCreateOrder: false,
    canApproveOrder: true,
    canPayInvoice: false,
    canManageSettings: false,
  },
  finance: {
    canCreateOrder: false,
    canApproveOrder: false,
    canPayInvoice: true,
    canManageSettings: false,
  },
};

export async function listUserBusinesses(): Promise<Business[]> {
  if (!USE_MOCK) {
    throw new Error("Backend B2B belum diaktifkan.");
  }
  return MOCK_BUSINESSES;
}

export async function getBusinessDashboardSummary(
  businessId: string,
): Promise<BusinessDashboardSummary | null> {
  if (!USE_MOCK) {
    throw new Error("Backend B2B belum diaktifkan.");
  }
  const business = MOCK_BUSINESSES.find((b) => b.id === businessId) ?? MOCK_BUSINESSES[0];
  if (!business) return null;

  const recentOrders = MOCK_ORDERS.filter((o) => o.businessId === business.id);
  const monthlySpend = recentOrders.reduce((sum, o) => sum + o.total, 0);

  return {
    business,
    branches: MOCK_BRANCHES.filter((b) => b.businessId === business.id),
    members: MOCK_MEMBERS.filter((m) => m.businessId === business.id),
    recentOrders,
    pendingApprovals: MOCK_APPROVALS.filter(
      (a) => a.businessId === business.id && a.status === "pending",
    ),
    dueInvoices: MOCK_INVOICES.filter(
      (i) => i.businessId === business.id && i.status !== "paid",
    ),
    shoppingLists: MOCK_SHOPPING_LISTS.filter((l) => l.businessId === business.id),
    creditLimit: MOCK_CREDIT_LIMITS.find((c) => c.businessId === business.id) ?? {
      businessId: business.id,
      enabled: false,
      limitAmount: 0,
      usedAmount: 0,
      overdueCount: 0,
    },
    notifications: MOCK_NOTIFICATIONS.filter((n) => n.businessId === business.id),
    monthlySpend,
  };
}

import { products as baseProducts } from "../data.ts";
import type {
  BusinessProduct,
  Order,
  OrderItem,
} from "../business/types.ts";

export function resolveBusinessUnitPrice(
  product: BusinessProduct,
  qty: number,
): number {
  if (product.contractPrice && product.contractPrice > 0) {
    return product.contractPrice;
  }
  const matchedTier = [...product.tiers]
    .sort((a, b) => b.minQty - a.minQty)
    .find((t) => qty >= t.minQty);
  return matchedTier ? matchedTier.unitPrice : product.wholesalePrice;
}

export async function listBusinessProducts(
  businessId: string,
): Promise<BusinessProduct[]> {
  if (!USE_MOCK) throw new Error("Backend B2B belum diaktifkan.");
  return baseProducts.map((p) => {
    const wholesalePrice = Math.round(p.price * 0.92);
    return {
      id: p.id,
      businessId,
      sku: `PAS-${String(p.id).padStart(4, "0")}`,
      slug: p.slug,
      name: p.name,
      category: p.category,
      unit: p.unit,
      moq: 2,
      stock: p.stock ?? 100,
      wholesalePrice,
      tiers: [
        { minQty: 5, unitPrice: Math.round(p.price * 0.88) },
        { minQty: 20, unitPrice: Math.round(p.price * 0.83) },
      ],
      contractPrice:
        businessId === "biz-1" && p.id === 13 ? 25_000 : undefined,
      image: p.image,
    };
  });
}

export async function listBusinessOrders(businessId: string): Promise<Order[]> {
  if (!USE_MOCK) throw new Error("Backend B2B belum diaktifkan.");
  return MOCK_ORDERS.filter((o) => o.businessId === businessId);
}

export async function getBusinessOrderById(
  businessId: string,
  orderId: string,
): Promise<Order | null> {
  if (!USE_MOCK) throw new Error("Backend B2B belum diaktifkan.");
  return (
    MOCK_ORDERS.find((o) => o.businessId === businessId && o.id === orderId) ??
    null
  );
}

export function buildOrderFromCart(params: {
  business: Business;
  branchName: string;
  branchId: string;
  createdBy: string;
  items: Array<{ product: BusinessProduct; qty: number }>;
  deliveryDate: string;
  deliverySlot: string;
  paymentMethod: Order["paymentMethod"];
}): Order {
  const {
    business,
    branchName,
    branchId,
    createdBy,
    items,
    deliveryDate,
    deliverySlot,
    paymentMethod,
  } = params;

  const orderId = `ord-b2b-${Date.now()}`;
  const orderItems: OrderItem[] = items.map((entry, idx) => {
    const unitPrice = resolveBusinessUnitPrice(entry.product, entry.qty);
    return {
      id: `oi-${Date.now()}-${idx}`,
      orderId,
      productId: entry.product.id,
      sku: entry.product.sku,
      productName: entry.product.name,
      unit: entry.product.unit,
      unitPrice,
      qty: entry.qty,
      lineTotal: unitPrice * entry.qty,
    };
  });

  const subtotal = orderItems.reduce((sum, i) => sum + i.lineTotal, 0);
  const vatAmount = Math.round((subtotal * business.vatRatePct) / 100);
  const shippingFee = business.defaultShippingFee;
  const total = subtotal + vatAmount + shippingFee;
  const needsApproval = total > business.approvalThreshold;

  return {
    id: orderId,
    businessId: business.id,
    branchId,
    branchName,
    ref: `B2B-2026-${String(Date.now()).slice(-4)}`,
    status: needsApproval ? "pending_approval" : "submitted",
    createdBy,
    subtotal,
    vatAmount,
    shippingFee,
    total,
    deliveryDate,
    deliverySlot,
    paymentMethod,
    items: orderItems,
    createdAt: new Date().toISOString(),
  };
}
