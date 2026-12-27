export type BusinessRole = "owner" | "purchaser" | "approver" | "finance";

export type BusinessVerificationStatus =
  | "pending"
  | "needs_revision"
  | "approved"
  | "rejected";

export type OrderStatus =
  | "draft"
  | "pending_approval"
  | "submitted"
  | "confirmed"
  | "packing"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled";

export type QuoteStatus =
  | "requested"
  | "offered"
  | "revision"
  | "accepted"
  | "rejected"
  | "expired";

export type InvoiceStatus =
  | "unpaid"
  | "in_review"
  | "partial"
  | "paid"
  | "overdue";

export interface Business {
  id: string;
  name: string;
  legalName?: string;
  category: "Warung" | "Restoran" | "Katering" | "Toko" | "Hotel" | "Lainnya";
  npwp?: string;
  picName: string;
  picPhone: string;
  picEmail: string;
  status: BusinessVerificationStatus;
  approvalThreshold: number;
  vatRatePct: number;
  defaultShippingFee: number;
  tempoEnabled: boolean;
  createdAt: string;
}

export interface BusinessMember {
  id: string;
  businessId: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  role: BusinessRole;
  active: boolean;
}

export interface Branch {
  id: string;
  businessId: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  picName: string;
  picPhone: string;
  isDefault: boolean;
}

export interface ProductUnit {
  unit: string;
  multiplier: number;
}

export interface PriceTier {
  minQty: number;
  unitPrice: number;
}

export interface BusinessProduct {
  id: number;
  businessId: string;
  sku: string;
  slug: string;
  name: string;
  category: string;
  unit: string;
  units?: ProductUnit[];
  moq: number;
  stock: number;
  wholesalePrice: number;
  tiers: PriceTier[];
  contractPrice?: number;
  image: string;
}

export interface ContractPrice {
  id: string;
  businessId: string;
  productId: number;
  contractPrice: number;
  validUntil: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: number;
  sku: string;
  productName: string;
  unit: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  businessId: string;
  branchId: string;
  branchName: string;
  ref: string;
  status: OrderStatus;
  createdBy: string;
  subtotal: number;
  vatAmount: number;
  shippingFee: number;
  total: number;
  deliveryDate: string;
  deliverySlot: string;
  paymentMethod: "transfer" | "qris" | "tempo_7" | "tempo_14";
  items: OrderItem[];
  createdAt: string;
}

export interface Cart {
  id: string;
  businessId: string;
  branchId: string;
  items: Array<{ productId: number; qty: number }>;
  notes?: string;
}

export interface Approval {
  id: string;
  businessId: string;
  orderId: string;
  orderRef: string;
  requestedBy: string;
  total: number;
  status: "pending" | "approved" | "rejected";
  decidedBy?: string;
  reason?: string;
  createdAt: string;
}

export interface QuoteRevision {
  id: string;
  quoteId: string;
  actor: "buyer" | "pasari";
  note: string;
  offeredTotal?: number;
  createdAt: string;
}

export interface Quote {
  id: string;
  businessId: string;
  ref: string;
  status: QuoteStatus;
  requestedBy: string;
  itemsCount: number;
  estimatedTotal: number;
  validUntil: string;
  revisions: QuoteRevision[];
  createdAt: string;
}

export interface Invoice {
  id: string;
  businessId: string;
  orderId: string;
  orderRef: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  subtotal: number;
  vatAmount: number;
  shippingFee: number;
  total: number;
  paidAmount: number;
  dueDate: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  businessId: string;
  invoiceId: string;
  amount: number;
  method: string;
  proofUrl?: string;
  status: "in_review" | "verified" | "rejected";
  createdAt: string;
}

export interface ShoppingList {
  id: string;
  businessId: string;
  name: string;
  itemsCount: number;
  lastOrderedAt?: string;
}

export interface Schedule {
  id: string;
  businessId: string;
  shoppingListId: string;
  frequency: "weekly" | "biweekly" | "monthly";
  nextDraftDate: string;
  active: boolean;
}

export interface Complaint {
  id: string;
  businessId: string;
  orderId: string;
  subject: string;
  status: "open" | "resolved";
  createdAt: string;
}

export interface CreditLimit {
  businessId: string;
  enabled: boolean;
  limitAmount: number;
  usedAmount: number;
  overdueCount: number;
}

export interface BusinessAuditLog {
  id: string;
  businessId: string;
  actorName: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface BusinessNotification {
  id: string;
  businessId: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface BusinessDashboardSummary {
  business: Business;
  branches: Branch[];
  members: BusinessMember[];
  recentOrders: Order[];
  pendingApprovals: Approval[];
  dueInvoices: Invoice[];
  shoppingLists: ShoppingList[];
  creditLimit: CreditLimit;
  notifications: BusinessNotification[];
  monthlySpend: number;
}
