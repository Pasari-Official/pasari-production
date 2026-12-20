import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getCustomerSession, getUserClient } from "@/lib/insforge/server";
import { AccountPortalClient, type CustomerOrderSummary } from "./AccountPortalClient";

export const metadata: Metadata = {
  title: "Akun Pelanggan",
  description: "Portal akun pelanggan PASARI untuk kelola profil, alamat tersimpan, dan riwayat pesanan.",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const customer = await getCustomerSession();
  if (!customer) {
    redirect("/portal?next=/akun");
  }

  let orders: CustomerOrderSummary[] = [];
  try {
    const client = await getUserClient();
    const { data } = await client.database
      .from("store_orders")
      .select("id, ref, status, total, payment_method, delivery_type, delivery_date, created_at, store_order_items(id)")
      .eq("user_id", customer.userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (Array.isArray(data)) {
      orders = data.map((row) => {
        const r = row as {
          id: string;
          ref: string;
          status: string;
          total: number;
          payment_method: string;
          delivery_type: string;
          delivery_date: string;
          created_at: string;
          store_order_items?: Array<{ id: number }>;
        };
        return {
          id: r.id,
          ref: r.ref,
          status: r.status,
          total: r.total,
          paymentMethod: r.payment_method,
          deliveryType: r.delivery_type,
          deliveryDate: r.delivery_date,
          createdAt: r.created_at,
          itemsCount: Array.isArray(r.store_order_items) ? r.store_order_items.length : 0,
        };
      });
    }
  } catch {
    orders = [];
  }

  return (
    <>
      <SiteHeader />
      <AccountPortalClient customer={customer} orders={orders} />
      <SiteFooter />
    </>
  );
}
