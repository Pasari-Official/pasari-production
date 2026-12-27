"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  Business,
  BusinessProduct,
  BusinessRole,
  Order,
} from "@/lib/business/types";
import {
  buildOrderFromCart,
  listUserBusinesses,
  ROLE_PERMISSIONS,
} from "@/lib/data-access/business";
import { MOCK_BRANCHES, MOCK_ORDERS } from "@/lib/mock-data/business";

export interface BusinessCartItem {
  product: BusinessProduct;
  qty: number;
}

interface BusinessContextValue {
  businesses: Business[];
  activeBusiness: Business | null;
  setActiveBusinessId: (id: string) => void;
  role: BusinessRole;
  setRole: (role: BusinessRole) => void;
  permissions: (typeof ROLE_PERMISSIONS)[BusinessRole];
  loading: boolean;
  cart: BusinessCartItem[];
  addToCart: (product: BusinessProduct, qty: number) => void;
  updateCartQty: (productId: number, qty: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  orders: Order[];
  registerBusiness: (input: {
    name: string;
    category: Business["category"];
    picName: string;
    picPhone: string;
    picEmail: string;
    npwp?: string;
  }) => Business;
  submitCartOrder: (params: {
    branchId: string;
    deliveryDate: string;
    deliverySlot: string;
    paymentMethod: Order["paymentMethod"];
  }) => Order | null;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

export function BusinessProvider({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string>("biz-1");
  const [role, setRole] = useState<BusinessRole>("owner");
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<BusinessCartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);

  useEffect(() => {
    let active = true;
    listUserBusinesses()
      .then((list) => {
        if (!active) return;
        setBusinesses(list);
        if (list.length > 0 && !list.some((b) => b.id === activeBusinessId)) {
          setActiveBusinessId(list[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeBusinessId]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.id === activeBusinessId) ?? businesses[0] ?? null,
    [businesses, activeBusinessId],
  );

  const addToCart = useCallback((product: BusinessProduct, qty: number) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, qty: i.qty + qty } : i,
        );
      }
      return [...prev, { product, qty: Math.max(product.moq, qty) }];
    });
  }, []);

  const updateCartQty = useCallback((productId: number, qty: number) => {
    setCart((prev) =>
      qty <= 0
        ? prev.filter((i) => i.product.id !== productId)
        : prev.map((i) => (i.product.id === productId ? { ...i, qty } : i)),
    );
  }, []);

  const removeFromCart = useCallback((productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const registerBusiness = useCallback(
    (input: {
      name: string;
      category: Business["category"];
      picName: string;
      picPhone: string;
      picEmail: string;
      npwp?: string;
    }) => {
      const created: Business = {
        id: `biz-${Date.now()}`,
        name: input.name,
        category: input.category,
        picName: input.picName,
        picPhone: input.picPhone,
        picEmail: input.picEmail,
        npwp: input.npwp,
        status: "pending",
        approvalThreshold: 2_500_000,
        vatRatePct: 11,
        defaultShippingFee: 25_000,
        tempoEnabled: false,
        createdAt: new Date().toISOString(),
      };
      setBusinesses((prev) => [created, ...prev]);
      setActiveBusinessId(created.id);
      return created;
    },
    [],
  );

  const submitCartOrder = useCallback(
    (params: {
      branchId: string;
      deliveryDate: string;
      deliverySlot: string;
      paymentMethod: Order["paymentMethod"];
    }) => {
      if (!activeBusiness || cart.length === 0) return null;
      const branch =
        MOCK_BRANCHES.find((b) => b.id === params.branchId) ?? MOCK_BRANCHES[0];
      const order = buildOrderFromCart({
        business: activeBusiness,
        branchId: branch?.id ?? "br-1",
        branchName: branch?.name ?? "Cabang Utama",
        createdBy: activeBusiness.picName,
        items: cart,
        deliveryDate: params.deliveryDate,
        deliverySlot: params.deliverySlot,
        paymentMethod: params.paymentMethod,
      });
      setOrders((prev) => [order, ...prev]);
      setCart([]);
      return order;
    },
    [activeBusiness, cart],
  );

  const value = useMemo<BusinessContextValue>(
    () => ({
      businesses,
      activeBusiness,
      setActiveBusinessId,
      role,
      setRole,
      permissions: ROLE_PERMISSIONS[role],
      loading,
      cart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      orders: orders.filter((o) => o.businessId === activeBusiness?.id),
      registerBusiness,
      submitCartOrder,
    }),
    [
      businesses,
      activeBusiness,
      role,
      loading,
      cart,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      orders,
      registerBusiness,
      submitCartOrder,
    ],
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error("useBusiness harus dipakai di dalam BusinessProvider");
  return ctx;
}
