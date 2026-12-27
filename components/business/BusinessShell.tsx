"use client";

import { useMemo, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  CheckSquare,
  ClipboardList,
  FileText,
  Home,
  LayoutGrid,
  ListChecks,
  MessageSquareMore,
  Settings,
  ShoppingBasket,
  Zap,
} from "lucide-react";
import { useBusiness } from "@/components/business/BusinessProvider";
import type { BusinessRole } from "@/lib/business/types";
import { ROLE_LABELS } from "@/lib/data-access/business";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
  visible: boolean;
}

export function BusinessShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { businesses, activeBusiness, setActiveBusinessId, role, setRole, permissions, loading } =
    useBusiness();

  const navItems = useMemo<NavItem[]>(
    () => [
      {
        href: "/business/dashboard",
        label: "Dashboard",
        icon: <Home size={18} />,
        visible: true,
      },
      {
        href: "/business/catalog",
        label: "Katalog Grosir",
        icon: <LayoutGrid size={18} />,
        visible: permissions.canCreateOrder,
      },
      {
        href: "/business/quick-order",
        label: "Quick Order",
        icon: <Zap size={18} />,
        visible: permissions.canCreateOrder,
      },
      {
        href: "/business/cart",
        label: "Keranjang B2B",
        icon: <ShoppingBasket size={18} />,
        visible: permissions.canCreateOrder,
      },
      {
        href: "/business/orders",
        label: "Pesanan",
        icon: <ClipboardList size={18} />,
        visible: true,
      },
      {
        href: "/business/approvals",
        label: "Persetujuan",
        icon: <CheckSquare size={18} />,
        visible: permissions.canApproveOrder,
      },
      {
        href: "/business/quotes",
        label: "Penawaran",
        icon: <MessageSquareMore size={18} />,
        visible: permissions.canCreateOrder || permissions.canApproveOrder,
      },
      {
        href: "/business/lists",
        label: "Daftar Rutin",
        icon: <ListChecks size={18} />,
        visible: permissions.canCreateOrder,
      },
      {
        href: "/business/invoices",
        label: "Invoice",
        icon: <FileText size={18} />,
        visible: permissions.canPayInvoice,
      },
      {
        href: "/business/analytics",
        label: "Analitik",
        icon: <BarChart3 size={18} />,
        visible: role === "owner" || role === "finance",
      },
      {
        href: "/business/settings",
        label: "Pengaturan",
        icon: <Settings size={18} />,
        visible: permissions.canManageSettings,
      },
    ],
    [permissions, role],
  );

  const visibleItems = navItems.filter((item) => item.visible);

  return (
    <div className="biz-shell">
      <header className="biz-topbar">
        <div className="biz-topbar-inner">
          <div className="biz-brand-wrap">
            <Link href="/business" className="biz-brand">
              <Image
                src="/asset/pasari-logo.webp"
                alt="PASARI Business"
                width={124}
                height={34}
                priority
                style={{ height: 30, width: "auto" }}
              />
              <span className="biz-badge">BUSINESS</span>
            </Link>
          </div>

          <div className="biz-controls">
            {businesses.length > 0 && (
              <label className="biz-select-wrap">
                <span>Usaha</span>
                <select
                  aria-label="Pilih usaha"
                  value={activeBusiness?.id ?? ""}
                  onChange={(e) => setActiveBusinessId(e.target.value)}
                >
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="biz-role-switcher" role="group" aria-label="Ganti peran B2B">
              {(Object.keys(ROLE_LABELS) as BusinessRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={role === r ? "is-active" : ""}
                  onClick={() => setRole(r)}
                >
                  {ROLE_LABELS[r]}
                </button>
              ))}
            </div>

            <Link href="/akun" className="biz-switch-b2c">
              <ArrowLeftRight size={14} />
              <span>Mode Pribadi</span>
            </Link>
          </div>
        </div>
      </header>

      <div className="biz-body">
        <aside className="biz-sidebar" aria-label="Menu PASARI Business">
          <div className="biz-sidebar-role">
            <small>Peran aktif</small>
            <strong>{ROLE_LABELS[role]}</strong>
          </div>
          <nav className="biz-nav">
            {visibleItems.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`biz-nav-link ${isActive ? "is-active" : ""}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main id="main-content" className="biz-main">
          {loading ? (
            <div className="loading-panel">Memuat portal PASARI Business…</div>
          ) : (
            children
          )}
        </main>
      </div>

      <nav className="biz-mobile-nav" aria-label="Navigasi mobile PASARI Business">
        {visibleItems.slice(0, 5).map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={isActive ? "is-active" : ""}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
