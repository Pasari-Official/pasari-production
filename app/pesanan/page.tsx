import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { getCustomerSession, getUserClient } from "@/lib/insforge/server";
import type { CustomerOrderSummary } from "@/app/akun/AccountPortalClient";
import { OrdersPortalClient } from "./OrdersPortalClient";

export const metadata: Metadata = {
  title: "Pesanan & pelacakan",
  description: "Pantau riwayat pesanan dan lacak status pengiriman PASARI Anda.",
  robots: { index: false, follow: true },
};

export const dynamic = "force-dynamic";

export default async function Orders() {
  const customer = await getCustomerSession();
  let orders: CustomerOrderSummary[] = [];

  if (customer) {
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
  }

  return (
    <>
      <SiteHeader />
      <OrdersPortalClient authenticated={Boolean(customer)} orders={orders} />
      <SiteFooter />
    </>
  );
}
