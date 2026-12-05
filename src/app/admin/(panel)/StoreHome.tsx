import Link from "next/link";
import type { AuthedAdmin } from "@/modules/admin/auth";
import { isManager } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import {
  getAnalyticsSummary,
  getTopProducts,
} from "@/modules/analytics/repository";
import { formatPrice } from "@/shared/lib/money";

export default async function StoreHome({ admin }: { admin: AuthedAdmin }) {
  const store = admin.storeName ?? "your store";
  const type =
    admin.storeType === "both"
      ? "Online + Offline"
      : admin.storeType === "online"
        ? "Online"
        : admin.storeType === "offline"
          ? "Offline"
          : null;

  const showAnalytics =
    isManager(admin) &&
    can(admin.role, "analytics.read_own") &&
    admin.storeId != null;

  const [summary, topProducts] = showAnalytics
    ? await Promise.all([
        getAnalyticsSummary({ storeId: admin.storeId! }),
        getTopProducts({ storeId: admin.storeId! }, 5),
      ])
    : [null, [] as Awaited<ReturnType<typeof getTopProducts>>];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">{store}</h1>
        <p className="mt-1 text-sm text-gray-500">
          Signed in as {admin.name}
          {type ? ` · ${type}` : ""}
        </p>
      </div>

      {summary && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-dark)]">
              Store analytics
            </h2>
            <p className="text-sm text-gray-500">
              Completed (delivered) this month · snapshots after refunds
              {summary.rangeFrom ? ` · since ${summary.rangeFrom.slice(0, 10)}` : ""}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                { label: "Gross sales", value: summary.all.grossSales },
                {
                  label: "Platform share (net)",
                  value: summary.all.platformShareNet,
                },
                { label: "Your net", value: summary.all.managerNetNet },
                {
                  label: "Shipments delivered",
                  value: summary.all.shipmentCount,
                  plain: true,
                },
              ] as const
            ).map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-[#e8eee4] bg-white p-5"
              >
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="mt-1 text-2xl font-bold text-[var(--color-dark)]">
                  {"plain" in card && card.plain
                    ? card.value
                    : formatPrice(card.value)}
                </p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="text-sm font-semibold text-[var(--color-dark)]">
                Online
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Gross {formatPrice(summary.online.grossSales)} · Share{" "}
                {formatPrice(summary.online.platformShareNet)} · Net{" "}
                {formatPrice(summary.online.managerNetNet)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="text-sm font-semibold text-[var(--color-dark)]">
                Offline
              </p>
              <p className="mt-2 text-sm text-gray-500">
                Gross {formatPrice(summary.offline.grossSales)} · Share{" "}
                {formatPrice(summary.offline.platformShareNet)} · Net{" "}
                {formatPrice(summary.offline.managerNetNet)}
              </p>
            </div>
          </div>
          {topProducts.length > 0 && (
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="mb-3 font-semibold text-[var(--color-dark)]">
                Top products
              </p>
              <ul className="space-y-2 text-sm">
                {topProducts.map((p) => (
                  <li
                    key={p.productId}
                    className="flex justify-between gap-2 text-gray-700"
                  >
                    <span>
                      {p.productName}{" "}
                      <span className="text-gray-400">×{p.qty}</span>
                    </span>
                    <span className="font-semibold">
                      {formatPrice(p.revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {isManager(admin) && (
          <>
            <Link
              href="/admin/products"
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 hover:border-[var(--color-primary)]"
            >
              <p className="font-bold text-[var(--color-dark)]">Products</p>
              <p className="mt-1 text-sm text-gray-500">
                Catalog for this store.
              </p>
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 hover:border-[var(--color-primary)]"
            >
              <p className="font-bold text-[var(--color-dark)]">Orders</p>
              <p className="mt-1 text-sm text-gray-500">Your shipments.</p>
            </Link>
            <Link
              href="/admin/returns"
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 hover:border-[var(--color-primary)]"
            >
              <p className="font-bold text-[var(--color-dark)]">Returns</p>
              <p className="mt-1 text-sm text-gray-500">Approve or reject.</p>
            </Link>
            <Link
              href="/admin/staff"
              className="rounded-2xl border border-[#e8eee4] bg-white p-5 hover:border-[var(--color-primary)]"
            >
              <p className="font-bold text-[var(--color-dark)]">Staff</p>
              <p className="mt-1 text-sm text-gray-500">
                Create sign-ins for this store.
              </p>
            </Link>
          </>
        )}
        {!isManager(admin) && (
          <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:col-span-2">
            <p className="font-bold text-[var(--color-dark)]">Staff home</p>
            <p className="mt-1 text-sm text-gray-500">
              Use Offline and Stock from the nav. Analytics stay with the manager.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
