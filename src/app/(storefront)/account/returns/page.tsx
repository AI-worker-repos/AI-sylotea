import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/modules/customers/auth";
import { listReturnsForCustomer } from "@/modules/returns/repository";
import { formatPrice } from "@/shared/lib/money";
import DisputeButton from "@/modules/returns/ui/DisputeButton";

export const metadata: Metadata = { title: "My returns" };
export const dynamic = "force-dynamic";

export default async function AccountReturnsPage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/account/login");

  const rows = await listReturnsForCustomer(customer.id);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-[var(--color-dark)]">Returns</h2>
      <p className="text-sm text-gray-500">
        Open a return from a delivered shipment on an order detail page.
      </p>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-[#e8eee4] bg-white px-5 py-10 text-center text-sm text-gray-500">
          No return requests yet.{" "}
          <Link href="/account/orders" className="font-semibold text-[var(--color-primary)]">
            View orders
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-[#e8eee4] rounded-2xl border border-[#e8eee4] bg-white">
          {rows.map((r) => (
            <li key={r.id} className="space-y-2 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--color-dark)]">
                  Return #{r.id} · {r.status.replace(/_/g, " ")}
                </p>
                <p className="text-sm font-semibold">
                  {formatPrice(r.requested_amount_bdt)}
                </p>
              </div>
              <p className="text-xs text-gray-500 capitalize">{r.reason}</p>
              {r.status === "manager_rejected" && (
                <DisputeButton returnId={r.id} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
