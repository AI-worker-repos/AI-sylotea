import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/modules/customers/auth";

export const dynamic = "force-dynamic";

export default async function AccountIndexPage() {
  const customer = await getCurrentCustomer();
  redirect(customer ? "/account/orders" : "/account/login");
}
