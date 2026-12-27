import type {
  Business,
  BusinessDashboardSummary,
  BusinessRole,
} from "@/lib/business/types";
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
} from "@/lib/mock-data/business";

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
