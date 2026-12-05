import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  getCurrentAdmin,
  isSuperAdmin,
  isManager,
} from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import {
  listAllReturns,
  listReturnsForStore,
} from "@/modules/returns/repository";
import { formatPrice } from "@/shared/lib/money";
import { formatDateTimeBd } from "@/shared/lib/datetime";
import AdminReturnActions from "@/modules/returns/ui/AdminReturnActions";

export const metadata: Metadata = { title: "Returns" };
export const dynamic = "force-dynamic";

export default async function AdminReturnsPage() {
  const admin = await getCurrentAdmin();
  if (!admin || admin.kind !== "user") redirect("/admin/login");

  const isAdmin = isSuperAdmin(admin);
  const canManage =
    isAdmin ||
    (isManager(admin) && can(admin.role, "returns.manage_own") && admin.storeId);
  if (!canManage) redirect("/admin");

  const rows = isAdmin
    ? await listAllReturns()
    : await listReturnsForStore(admin.storeId!);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Returns</h1>
        <p className="mt-0.5 text-sm text-gray-500">
          {isAdmin ? "All stores" : "Your store shipments"} · {rows.length} shown
        </p>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-[#e8eee4] bg-white px-5 py-12 text-center text-sm text-gray-400">
          No return requests yet.
        </p>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link
                    href={`/admin/orders/${r.order_ref}`}
                    className="font-mono font-semibold text-[var(--color-dark)] hover:text-[var(--color-primary)]"
                  >
                    {r.order_ref}
                  </Link>
                  <p className="text-xs text-gray-500">
                    Return #{r.id} · Shipment {r.shipment_index} ·{" "}
                    {r.status.replace(/_/g, " ")}
                    {isAdmin && "store_id" in r
                      ? ` · store ${(r as { store_id: number }).store_id}`
                      : ""}
                  </p>
                  <p className="mt-1 text-sm capitalize text-gray-600">
                    {r.reason} · requested {formatPrice(r.requested_amount_bdt)}
                    {r.approved_amount_bdt != null
                      ? ` · approved ${formatPrice(r.approved_amount_bdt)}`
                      : ""}
                  </p>
                  <p className="text-xs text-gray-400">
                    {formatDateTimeBd(r.created_at)}
                  </p>
                </div>
              </div>
              <AdminReturnActions
                returnId={r.id}
                status={r.status}
                isAdmin={isAdmin}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
