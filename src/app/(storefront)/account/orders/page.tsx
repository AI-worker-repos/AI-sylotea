import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/modules/customers/auth";
import { listOrdersForCustomer } from "@/modules/orders/repository";
import { formatPrice } from "@/shared/lib/money";
import { formatDateTimeBd } from "@/shared/lib/datetime";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/account/login");

  const orders = await listOrdersForCustomer(customer.id);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-[var(--color-dark)]">Orders</h2>
      {orders.length === 0 ? (
        <p className="rounded-2xl border border-[#e8eee4] bg-white px-5 py-10 text-center text-sm text-gray-500">
          No orders yet.{" "}
          <Link href="/shop" className="font-semibold text-[var(--color-primary)]">
            Browse the shop
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-[#e8eee4] rounded-2xl border border-[#e8eee4] bg-white">
          {orders.map((o) => (
            <li key={o.order_ref}>
              <Link
                href={`/account/orders/${o.order_ref}`}
                className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 hover:bg-gray-50"
              >
                <div>
                  <p className="font-mono font-semibold text-[var(--color-dark)]">
                    {o.order_ref}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatDateTimeBd(o.created_at)} · {o.status}
                  </p>
                </div>
                <p className="font-semibold text-[var(--color-primary)]">
                  {formatPrice(o.total)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
