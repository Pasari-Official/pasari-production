import { redirect } from "next/navigation";
import { getCustomerSession } from "@/lib/insforge/server";
import CheckoutClient from "./CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const customer = await getCustomerSession();
  if (!customer) {
    redirect("/portal?next=/checkout&reason=checkout");
  }
  return <CheckoutClient initialCustomer={customer} />;
}
