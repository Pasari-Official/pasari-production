"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Business, BusinessRole } from "@/lib/business/types";
import { listUserBusinesses, ROLE_PERMISSIONS } from "@/lib/data-access/business";

interface BusinessContextValue {
  businesses: Business[];
  activeBusiness: Business | null;
  setActiveBusinessId: (id: string) => void;
  role: BusinessRole;
  setRole: (role: BusinessRole) => void;
  permissions: (typeof ROLE_PERMISSIONS)[BusinessRole];
  loading: boolean;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

export function BusinessProvider({ children }: { children: ReactNode }) {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string>("biz-1");
  const [role, setRole] = useState<BusinessRole>("owner");
  const [loading, setLoading] = useState(true);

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

  const value = useMemo<BusinessContextValue>(
    () => ({
      businesses,
      activeBusiness,
      setActiveBusinessId,
      role,
      setRole,
      permissions: ROLE_PERMISSIONS[role],
      loading,
    }),
    [businesses, activeBusiness, role, loading],
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness() {
  const ctx = useContext(BusinessContext);
  if (!ctx) throw new Error("useBusiness harus dipakai di dalam BusinessProvider");
  return ctx;
}
