export type Role = 'sales_rep' | 'sales_manager' | 'pricing_manager' | 'finance_manager' | 'admin' | 'viewer';
export type Permission =
  | 'dashboard:read' | 'analytics:read' | 'activity:read'
  | 'orders:read' | 'quote:create' | 'order:confirm' | 'checkout:use'
  | 'products:read' | 'products:manage' | 'catalog:manage'
  | 'price:read' | 'price:manage' | 'price:approve'
  | 'customers:read' | 'customers:manage'
  | 'inventory:read' | 'inventory:manage' | 'delivery:manage'
  | 'finance:read' | 'receivables:manage' | 'invoice:read' | 'invoice:issue'
  | 'documents:read' | 'documents:manage' | 'reports:read'
  | 'users:manage' | 'settings:manage' | 'export:run';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Super Administrator', sales_manager: 'Sales Manager', sales_rep: 'Sales Representative',
  pricing_manager: 'Pricing Manager', finance_manager: 'Finance Manager', viewer: 'Viewer / Read Only',
};

export const grants: Record<Role, Permission[]> = {
  admin: ['dashboard:read','analytics:read','activity:read','orders:read','quote:create','order:confirm','checkout:use','products:read','products:manage','catalog:manage','price:read','price:manage','price:approve','customers:read','customers:manage','inventory:read','inventory:manage','delivery:manage','finance:read','receivables:manage','invoice:read','invoice:issue','documents:read','documents:manage','reports:read','users:manage','settings:manage','export:run'],
  sales_manager: ['dashboard:read','analytics:read','activity:read','orders:read','quote:create','order:confirm','checkout:use','products:read','catalog:manage','customers:read','customers:manage','inventory:read','delivery:manage','documents:read','documents:manage','reports:read','export:run'],
  sales_rep: ['dashboard:read','orders:read','quote:create','order:confirm','checkout:use','products:read','customers:read','inventory:read','delivery:manage','documents:read','documents:manage'],
  pricing_manager: ['dashboard:read','analytics:read','activity:read','products:read','products:manage','catalog:manage','price:read','price:manage','customers:read','inventory:read','documents:read','reports:read','export:run'],
  finance_manager: ['dashboard:read','analytics:read','activity:read','orders:read','price:read','price:approve','customers:read','finance:read','receivables:manage','invoice:read','invoice:issue','documents:read','documents:manage','reports:read','export:run'],
  viewer: ['dashboard:read','analytics:read','activity:read','orders:read','products:read','price:read','customers:read','inventory:read','finance:read','invoice:read','documents:read','reports:read'],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return grants[role]?.includes(permission) ?? false;
}

const pagePermissions: Record<string, Permission> = {
  'Executive Dashboard':'dashboard:read','Business Analytics':'analytics:read','Activity Center':'activity:read',
  'Orders':'orders:read','Quotations':'orders:read','B2B Checkout Simulator':'checkout:use',
  'Product Master':'products:read','Catalog Management':'products:read',
  'Daily Price Update':'price:read','Price Groups':'price:read','Contract Pricing':'price:read','Volume Discounts':'price:read','Price Approval':'price:approve',
  'All Customers':'customers:read','B2B Accounts':'customers:read',
  'Stock Overview':'inventory:read','Warehouse':'inventory:read','Suppliers & PO':'inventory:read',
  'Delivery Management':'delivery:manage','Financial Overview':'finance:read','Receivables':'receivables:manage',
  'Document Center':'documents:read','Reports':'reports:read','Users & Permissions':'users:manage','Settings & Audit Logs':'settings:manage',
};
export function canOpenPage(role: Role, page: string): boolean {
  const permission = pagePermissions[page];
  return !!permission && hasPermission(role, permission);
}

export function permissionForModal(modal: string): Permission {
  const s = modal.toLowerCase();
  if (s.includes('review approval')) return 'price:approve';
  if (s.startsWith('detail pesanan') || s.startsWith('detail order')) return 'orders:read';
  if (s.startsWith('detail produk')) return 'products:read';
  if (s.startsWith('detail pelanggan') || s.startsWith('profil pelanggan') || s.includes('riwayat transaksi')) return 'customers:read';
  if (s.startsWith('preview')) return 'documents:read';
  if (s.includes('kontrak harga') || s.includes('aturan harga') || s.includes('price groups') || s.includes('contract pricing') || s.includes('aturan volume') || s.includes('import harga') || s.includes('daily price')) return 'price:manage';
  if (s.includes('mutasi stok') || s.includes('stock opname') || s.includes('warehouse') || s.includes('supplier') || s.includes('purchase order') || s.includes('suppliers & po') || s.includes('stock overview')) return 'inventory:manage';
  if (s.includes('delivery')) return 'delivery:manage';
  if (s.includes('produk') || s.includes('import produk') || s.includes('product master')) return 'products:manage';
  if (s.includes('invoice')) return 'invoice:issue';
  if (s.includes('quotation')) return 'quote:create';
  if (s.includes('price list') || s.includes('katalog')) return 'catalog:manage';
  if (s.includes('pelanggan') || s.includes('customer') || s.includes('b2b accounts')) return 'customers:manage';
  if (s.includes('receivable') || s.includes('piutang')) return 'receivables:manage';
  if (s.includes('users') || s.includes('pengaturan') || s.includes('settings') || s.includes('approval') || s.includes('audit logs') || s.includes('business analytics') || s.includes('activity center') || s.includes('executive dashboard') || s.includes('reports')) return 'settings:manage';
  if (s.includes('orders') || s.includes('pesanan')) return 'order:confirm';
  return 'documents:manage';
}
