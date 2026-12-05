import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listUnsettledShipments } from "@/modules/analytics/repository";
import { formatPrice } from "@/shared/lib/money";
import { formatDateTimeBd } from "@/shared/lib/datetime";
import SettleButton from "@/modules/analytics/ui/SettleButton";

export const metadata: Metadata = { title: "Settlements" };
export const dynamic = "force-dynamic";

export default async function SettlementsPage() {
  const admin = await getCurrentAdmin();
  if (
    !admin ||
    !isSuperAdmin(admin) ||
    !can(admin.role, "commissions.settle")
  ) {
    redirect("/admin");
  }

  const rows = await listUnsettledShipments({ limit: 100 });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">
          Settlements
        </h1>
        <p className="mt-0.5 text-sm text-gray-500">
          Delivered shipments with unsettled platform commission · records debt
          cleared only (no money movement) · {rows.length} shown
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-[#e8eee4] bg-white px-5 py-12 text-center text-sm text-gray-400">
          Nothing unsettled. All delivered commission is marked settled, or there
          are no delivered shipments yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3 text-left">Order</th>
                <th className="px-4 py-3 text-left">Store</th>
                <th className="hidden px-4 py-3 text-left sm:table-cell">Channel</th>
                <th className="hidden px-4 py-3 text-right md:table-cell">Platform share</th>
                <th className="px-4 py-3 text-right">After refunds</th>
                <th className="px-4 py-3 text-left hidden lg:table-cell">Delivered</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8eee4]">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/orders/${r.orderRef}`}
                      className="font-mono font-semibold text-[var(--color-dark)] hover:text-[var(--color-primary)]"
                    >
                      {r.orderRef}
                    </Link>
                    <p className="text-xs text-gray-400">
                      Shipment {r.shipmentIndex}
                    </p>
                  </td>
                  <td className="max-w-[8rem] truncate px-4 py-3 text-gray-600 sm:max-w-none">
                    {r.storeName}
                  </td>
                  <td className="hidden px-4 py-3 capitalize text-gray-600 sm:table-cell">
                    {r.saleChannel}
                  </td>
                  <td className="hidden px-4 py-3 text-right md:table-cell">
                    {formatPrice(r.platformShare)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {formatPrice(r.unsettledShare)}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 hidden lg:table-cell">
                    {formatDateTimeBd(r.updatedAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <SettleButton shipmentId={r.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
