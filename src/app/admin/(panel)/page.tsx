import type { Metadata } from "next";
import Link from "next/link";
import {
  getOrderStats,
  getUnpaidOrderCount,
  getLowStockItems,
  countPendingChangeRequests,
} from "@/shared/db/queries";
import { ORDER_STATUSES } from "@/shared/db/schema";
import type { OrderStatus } from "@/shared/db/schema";
import { formatPrice } from "@/shared/lib/money";
import { formatDateTimeBd } from "@/shared/lib/datetime";
import OrderJumpForm from "./OrderJumpForm";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import StoreHome from "./StoreHome";
import {
  getAnalyticsSummary,
  getStoreBreakdown,
} from "@/modules/analytics/repository";
import { getReviewQueueSummary } from "@/modules/catalog/review-queue";

export const metadata: Metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const STATUS_COLOR: Record<OrderStatus, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  shipped: "bg-orange-100 text-orange-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

type PeriodStats = {
  today: number;
  week: number;
  month: number;
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
};

function VolumeCards({
  stats,
  unpaidCount,
  href = "/admin/orders",
}: {
  stats: PeriodStats;
  unpaidCount?: number;
  href?: string;
}) {
  const cards: Array<{
    label: string;
    value: number;
    href: string;
    highlight?: boolean;
  }> = [
    { label: "Today", value: stats.today, href },
    { label: "This week", value: stats.week, href },
    { label: "This month", value: stats.month, href },
  ];
  if (typeof unpaidCount === "number") {
    cards.push({
      label: "Unpaid COD",
      value: unpaidCount,
      href: "/admin/orders?payment=unpaid",
      highlight: unpaidCount > 0,
    });
  }

  return (
    <div className={`grid gap-4 sm:grid-cols-2 ${cards.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {cards.map((stat) => (
        <Link
          key={stat.label}
          href={stat.href}
          className={`rounded-2xl border p-5 transition-colors hover:border-[var(--color-primary)] ${
            stat.highlight
              ? "border-yellow-300 bg-yellow-50"
              : "border-[#e8eee4] bg-white"
          }`}
        >
          <p className={`text-sm ${stat.highlight ? "font-semibold text-yellow-700" : "text-gray-500"}`}>
            {stat.label}
          </p>
          <p className={`mt-1 text-3xl font-bold ${stat.highlight ? "text-yellow-700" : "text-[var(--color-dark)]"}`}>
            {stat.value}
          </p>
        </Link>
      ))}
    </div>
  );
}

function RevenueCards({ stats, note }: { stats: PeriodStats; note: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {[
        { label: "Revenue today", value: stats.todayRevenue },
        { label: "Revenue this week", value: stats.weekRevenue },
        { label: "Revenue this month", value: stats.monthRevenue },
      ].map((stat) => (
        <div
          key={stat.label}
          className="rounded-2xl border border-[#e8eee4] bg-white p-5"
        >
          <p className="text-sm text-gray-500">{stat.label}</p>
          <p className="mt-1 text-2xl font-bold text-[var(--color-dark)]">
            {formatPrice(stat.value)}
          </p>
          <p className="mt-1 text-xs text-gray-400">{note}</p>
        </div>
      ))}
    </div>
  );
}

export default async function AdminDashboard() {
  const admin = await getCurrentAdmin();
  if (admin && !isSuperAdmin(admin)) {
    return <StoreHome admin={admin} />;
  }
  const showRevenue = admin ? isSuperAdmin(admin) : false;

  const [stats, unpaidCount, lowStock, pendingCounts, analytics, reviewQueue, storeBreakdown] =
    await Promise.all([
      getOrderStats(),
      getUnpaidOrderCount(),
      getLowStockItems(5).catch(() => []),
      showRevenue
        ? countPendingChangeRequests().catch(() => ({
            product: 0,
            category: 0,
            stock: 0,
            total: 0,
          }))
        : Promise.resolve({ product: 0, category: 0, stock: 0, total: 0 }),
      showRevenue
        ? getAnalyticsSummary({}).catch(() => null)
        : Promise.resolve(null),
      showRevenue
        ? getReviewQueueSummary().catch(() => null)
        : Promise.resolve(null),
      showRevenue
        ? getStoreBreakdown({}).catch(() => [])
        : Promise.resolve([]),
    ]);

  const statusMap = Object.fromEntries(
    stats.byStatus.map((s) => [s.status, s.total]),
  ) as Partial<Record<OrderStatus, number>>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">Dashboard</h1>
        <div className="w-full max-w-md">
          <OrderJumpForm />
        </div>
      </div>

      {showRevenue && reviewQueue && reviewQueue.totalPending > 0 && (
        <Link
          href="/admin/products"
          className="block rounded-2xl border border-amber-200 bg-amber-50 p-5 transition-colors hover:border-amber-300"
        >
          <p className="font-bold text-amber-950">Review queue</p>
          <p className="mt-1 text-sm text-amber-900/80">
            {reviewQueue.totalPending} waiting
            {reviewQueue.oldestAgeHuman
              ? ` · oldest ${reviewQueue.oldestAgeHuman}`
              : ""}
            {" · "}
            {reviewQueue.hiddenByEdit} hidden by pending edits
            {" · "}
            {reviewQueue.pendingFirstPublish} first publish ·{" "}
            {reviewQueue.pendingEdits} edits
          </p>
        </Link>
      )}

      {showRevenue && analytics && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[var(--color-dark)]">
                Platform analytics
              </h2>
              <p className="text-sm text-gray-500">
                Completed (delivered) this month · commission snapshots after refunds
              </p>
            </div>
            <div className="flex gap-3 text-sm">
              <Link
                href="/admin/settlements"
                className="font-semibold text-[var(--color-primary)] hover:underline"
              >
                Settlements
              </Link>
              <Link
                href="/admin/audit"
                className="font-semibold text-[var(--color-primary)] hover:underline"
              >
                Audit
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="text-sm text-gray-500">Gross sales</p>
              <p className="mt-1 text-2xl font-bold text-[var(--color-dark)]">
                {formatPrice(analytics.all.grossSales)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="text-sm text-gray-500">Platform revenue (net)</p>
              <p className="mt-1 text-2xl font-bold text-[var(--color-primary)]">
                {formatPrice(analytics.all.platformShareNet)}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Gross {formatPrice(analytics.all.platformShareGross)} − refunds{" "}
                {formatPrice(analytics.all.platformShareReversed)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="text-sm text-gray-500">Unsettled debt</p>
              <p className="mt-1 text-2xl font-bold text-[var(--color-dark)]">
                {formatPrice(analytics.unsettledDebtBdt)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="text-sm text-gray-500">Suspended products</p>
              <p className="mt-1 text-2xl font-bold text-[var(--color-dark)]">
                {analytics.suspendedProducts}
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Effective mix {analytics.all.effectiveRateBps / 100}%
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="font-semibold text-[var(--color-dark)]">Online</p>
              <p className="mt-2 text-sm text-gray-500">
                Gross {formatPrice(analytics.online.grossSales)} · Revenue{" "}
                {formatPrice(analytics.online.platformShareNet)} ·{" "}
                {analytics.online.shipmentCount} shipments
              </p>
            </div>
            <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
              <p className="font-semibold text-[var(--color-dark)]">Offline</p>
              <p className="mt-2 text-sm text-gray-500">
                Gross {formatPrice(analytics.offline.grossSales)} · Revenue{" "}
                {formatPrice(analytics.offline.platformShareNet)} ·{" "}
                {analytics.offline.shipmentCount} shipments
              </p>
            </div>
          </div>
          {storeBreakdown.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <th className="px-4 py-3 text-left">Store</th>
                    <th className="px-4 py-3 text-right">Gross</th>
                    <th className="px-4 py-3 text-right">Platform net</th>
                    <th className="px-4 py-3 text-right">Unsettled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eee4]">
                  {storeBreakdown.slice(0, 8).map((row) => (
                    <tr key={row.storeId}>
                      <td className="px-4 py-3 font-semibold text-[var(--color-dark)]">
                        {row.storeName}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatPrice(row.totals.grossSales)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatPrice(row.totals.platformShareNet)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {formatPrice(row.unsettledDebtBdt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {showRevenue && pendingCounts.total > 0 && (
        <section className="rounded-2xl border border-[#e8eee4] bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-[var(--color-dark)]">Pending changes</h2>
            <p className="text-sm text-gray-500">
              {pendingCounts.total} request{pendingCounts.total !== 1 ? "s" : ""} awaiting approval
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                { label: "Products", count: pendingCounts.product, href: "/admin/products" },
                { label: "Categories", count: pendingCounts.category, href: "/admin/categories" },
                { label: "Stock", count: pendingCounts.stock, href: "/admin/stock" },
              ] as const
            ).map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 transition-colors hover:border-[var(--color-primary)]"
              >
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className="mt-1 text-2xl font-bold text-[var(--color-dark)]">{item.count}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Combined — all channels */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-dark)]">All sales</h2>
            <p className="text-sm text-gray-500">Online COD + offline counter sales combined</p>
          </div>
        </div>
        <VolumeCards stats={stats.combined} href="/admin/orders" />
        {showRevenue && (
          <RevenueCards stats={stats.combined} note="All channels · excludes cancelled" />
        )}
      </section>

      {/* Online */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-dark)]">Online orders</h2>
            <p className="text-sm text-gray-500">Website COD orders</p>
          </div>
          <Link href="/admin/orders" className="text-sm font-semibold text-[var(--color-primary)] hover:underline">
            View orders →
          </Link>
        </div>
        <VolumeCards stats={stats.online} unpaidCount={unpaidCount} href="/admin/orders" />
        {showRevenue && (
          <RevenueCards stats={stats.online} note="Online · excludes cancelled" />
        )}
      </section>

      {/* Offline */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-dark)]">Offline sales</h2>
            <p className="text-sm text-gray-500">In-store counter sales</p>
          </div>
          <Link href="/admin/offline" className="text-sm font-semibold text-[var(--color-primary)] hover:underline">
            View offline →
          </Link>
        </div>
        <VolumeCards stats={stats.offline} href="/admin/offline" />
        {showRevenue && (
          <RevenueCards stats={stats.offline} note="Offline · excludes cancelled" />
        )}
      </section>

      {/* Low stock */}
      {lowStock.length > 0 && (
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-orange-900">Low / unavailable stock</h2>
            <Link
              href="/admin/stock"
              className="text-sm font-semibold text-orange-800 hover:underline"
            >
              Manage stock →
            </Link>
          </div>
          <ul className="space-y-1.5 text-sm">
            {lowStock.slice(0, 8).map((row) => (
              <li
                key={`${row.product_id}-${row.variant_label}`}
                className="flex flex-wrap items-center justify-between gap-2 text-orange-900"
              >
                <span>
                  {row.product_name}{" "}
                  <span className="text-orange-700/80">({row.variant_label})</span>
                </span>
                <span className="font-semibold">
                  {!row.is_available
                    ? "Unavailable"
                    : row.stock_qty === null
                      ? "—"
                      : `${row.stock_qty} left`}
                </span>
              </li>
            ))}
          </ul>
          {lowStock.length > 8 && (
            <p className="mt-3 text-xs text-orange-700">
              +{lowStock.length - 8} more — see Stock
            </p>
          )}
        </div>
      )}

      {/* Status breakdown — online COD workflow */}
      <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
        <h2 className="mb-4 font-bold text-[var(--color-dark)]">Online orders by status</h2>
        <div className="flex flex-wrap gap-3">
          {ORDER_STATUSES.map((status) => (
            <Link
              key={status}
              href={`/admin/orders?status=${status}`}
              className="flex items-center gap-2 rounded-full border border-[#e8eee4] px-4 py-2 text-sm transition-colors hover:border-[var(--color-primary)]"
            >
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_COLOR[status]}`}>
                {statusMap[status] ?? 0}
              </span>
              {STATUS_LABEL[status]}
            </Link>
          ))}
        </div>
      </div>

      {/* Recent across channels */}
      <div className="rounded-2xl border border-[#e8eee4] bg-white">
        <div className="flex items-center justify-between border-b border-[#e8eee4] px-5 py-4">
          <h2 className="font-bold text-[var(--color-dark)]">Recent sales</h2>
          <div className="flex gap-3 text-sm">
            <Link href="/admin/orders" className="font-semibold text-[var(--color-primary)] hover:underline">
              Orders
            </Link>
            <Link href="/admin/offline" className="font-semibold text-[var(--color-primary)] hover:underline">
              Offline
            </Link>
          </div>
        </div>
        {stats.recent.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            No sales yet. Online orders and offline sales will appear here.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3 text-left">Reference</th>
                  <th className="px-5 py-3 text-left">Channel</th>
                  <th className="px-5 py-3 text-left">Customer</th>
                  <th className="px-5 py-3 text-left">Phone</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-left">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eee4]">
                {stats.recent.map((order) => {
                  const isOffline = (order.sale_channel ?? "online") === "offline";
                  return (
                    <tr key={order.order_ref} className="hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <Link
                          href={`/admin/orders/${order.order_ref}`}
                          className="font-mono font-semibold text-[var(--color-primary)] hover:underline"
                        >
                          {order.order_ref}
                        </Link>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-xs font-bold ${
                            isOffline
                              ? "border-slate-200 bg-slate-100 text-slate-700"
                              : "border-[var(--color-primary)]/30 bg-[var(--color-light)] text-[var(--color-primary)]"
                          }`}
                        >
                          {isOffline ? "Offline" : "Online"}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-gray-700">{order.customer_name}</td>
                      <td className="px-5 py-3 text-gray-500">{order.customer_phone}</td>
                      <td className="px-5 py-3 text-right font-semibold text-[var(--color-dark)]">
                        {formatPrice(order.total)}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLOR[order.status]}`}>
                          {STATUS_LABEL[order.status]}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs whitespace-nowrap text-gray-400">
                        {formatDateTimeBd(order.created_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
