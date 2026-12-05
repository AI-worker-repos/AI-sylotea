import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listOrders } from "@/shared/db/queries";
import { ORDER_STATUSES } from "@/shared/db/schema";
import type { OrderStatus } from "@/shared/db/schema";
import { formatPrice } from "@/shared/lib/money";
import { formatDateTimeBd } from "@/shared/lib/datetime";
import {
  buildListUrl,
  parseDateParam,
  parsePage,
  parsePageSize,
} from "@/modules/admin/list-query";
import AdminPagination from "@/modules/admin/ui/AdminPagination";
import OrderListFilters from "@/modules/admin/ui/OrderListFilters";
import {
  getCurrentAdmin,
  isSuperAdmin,
} from "@/modules/admin/auth";
import { canAccessOnlineShipments } from "@/modules/admin/permissions";
import { listShipmentsWithOrderForStore } from "@/modules/orders/repository";
import ShipmentStatusForm from "@/modules/orders/ui/ShipmentStatusForm";

export const metadata: Metadata = { title: "Orders" };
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

interface Props {
  searchParams: Promise<{
    status?: string;
    page?: string;
    payment?: string;
    q?: string;
    from?: string;
    to?: string;
    pageSize?: string;
  }>;
}

export default async function AdminOrdersPage({ searchParams }: Props) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.kind !== "user") redirect("/admin/login");

  const canOnline = canAccessOnlineShipments({
    role: admin.role,
    canManageOnlineOrders: admin.canManageOnlineOrders,
  });
  if (!canOnline) redirect("/admin");

  if (!isSuperAdmin(admin)) {
    return <ManagerShipmentsView adminStoreId={admin.storeId!} searchParams={searchParams} />;
  }

  return <AdminParentOrdersView searchParams={searchParams} />;
}

async function ManagerShipmentsView({
  adminStoreId,
  searchParams,
}: {
  adminStoreId: number;
  searchParams: Props["searchParams"];
}) {
  const params = await searchParams;
  const statusFilter = ORDER_STATUSES.includes(params.status as OrderStatus)
    ? (params.status as OrderStatus)
    : undefined;

  const rows = await listShipmentsWithOrderForStore(adminStoreId, {
    status: statusFilter,
    limit: 100,
  }).catch(() => []);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">
            Online orders
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Your shipments only · {rows.length} shown
          </p>
        </div>
        <Link
          href="/admin/offline"
          className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
        >
          Offline sales →
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/orders"
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            !statusFilter
              ? "bg-[var(--color-primary)] text-white"
              : "bg-gray-100 text-gray-600"
          }`}
        >
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              statusFilter === s
                ? "bg-[var(--color-primary)] text-white"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            {STATUS_LABEL[s]}
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-gray-400">
            No shipments match the current filters.
          </p>
        ) : (
          <div className="divide-y divide-[#e8eee4]">
            {rows.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/orders/${s.order_ref}`}
                      className="font-mono font-semibold text-[var(--color-dark)] hover:text-[var(--color-primary)]"
                    >
                      {s.order_ref}
                    </Link>
                    <span className="text-xs text-gray-500">
                      Shipment {s.shipment_index} of {s.shipment_count}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLOR[s.status]}`}
                    >
                      {STATUS_LABEL[s.status]}
                    </span>
                  </div>
                  <p className="text-sm text-gray-700">
                    {s.customer_name} ·{" "}
                    <a
                      href={`tel:${s.customer_phone}`}
                      className="hover:text-[var(--color-primary)]"
                    >
                      {s.customer_phone}
                    </a>
                  </p>
                  <p className="text-xs text-gray-400">
                    {s.district} · merch {formatPrice(s.subtotal)} · delivery{" "}
                    {s.delivery_charge === 0
                      ? "FREE"
                      : formatPrice(s.delivery_charge)}{" "}
                    · {formatDateTimeBd(s.created_at)}
                  </p>
                </div>
                <ShipmentStatusForm shipmentId={s.id} currentStatus={s.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

async function AdminParentOrdersView({
  searchParams,
}: {
  searchParams: Props["searchParams"];
}) {
  const params = await searchParams;
  const statusFilter = ORDER_STATUSES.includes(params.status as OrderStatus)
    ? (params.status as OrderStatus)
    : undefined;
  const paymentFilter: "unpaid" | "paid" | undefined =
    params.payment === "unpaid" || params.payment === "paid"
      ? params.payment
      : undefined;
  const q = (params.q ?? "").trim();
  const from = parseDateParam(params.from);
  const to = parseDateParam(params.to);
  const pageSize = parsePageSize(params.pageSize);
  let page = parsePage(params.page);

  const listOpts = {
    status: statusFilter,
    paymentStatus: paymentFilter,
    saleChannel: "online" as const,
    q: q || undefined,
    fromDate: from,
    toDate: to,
    pageSize,
  };

  let { rows, total } = await listOrders({ ...listOpts, page });
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (page > totalPages && total > 0) {
    page = totalPages;
    ({ rows, total } = await listOrders({ ...listOpts, page }));
  }

  const filterState = {
    q: q || undefined,
    from,
    to,
    status: statusFilter,
    payment: paymentFilter,
    pageSize,
  };

  function hrefForPage(p: number) {
    return buildListUrl("/admin/orders", { ...filterState, page: p });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">Orders</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            Online COD orders · {total} result{total !== 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/admin/offline"
          className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
        >
          Offline sales →
        </Link>
      </div>

      <OrderListFilters
        action="/admin/orders"
        q={q}
        from={from}
        to={to}
        pageSize={pageSize}
        status={statusFilter}
        payment={paymentFilter}
        showStatusFilters
        showPaymentFilters
        clearHref="/admin/orders"
      />

      <div className="rounded-2xl border border-[#e8eee4] bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-gray-400">
            No orders match the current filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e8eee4] bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-5 py-3 text-left">Reference</th>
                  <th className="px-5 py-3 text-left">Customer</th>
                  <th className="px-5 py-3 text-left hidden sm:table-cell">Phone</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3 text-left">Status</th>
                  <th className="px-5 py-3 text-left hidden md:table-cell">Payment</th>
                  <th className="px-5 py-3 text-left hidden lg:table-cell">Date</th>
                  <th className="px-5 py-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eee4]">
                {rows.map((order) => (
                  <tr key={order.order_ref} className="hover:bg-gray-50">
                    <td className="px-5 py-3">
                      <span className="font-mono font-semibold text-[var(--color-dark)]">
                        {order.order_ref}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-700">{order.customer_name}</td>
                    <td className="px-5 py-3 text-gray-500 hidden sm:table-cell">
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="hover:text-[var(--color-primary)]"
                      >
                        {order.customer_phone}
                      </a>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[var(--color-dark)]">
                      {formatPrice(order.total)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLOR[order.status]}`}
                      >
                        {STATUS_LABEL[order.status]}
                      </span>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          (order.payment_status ?? "unpaid") === "paid"
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "border-yellow-200 bg-yellow-50 text-yellow-700"
                        }`}
                      >
                        {(order.payment_status ?? "unpaid") === "paid"
                          ? "Paid"
                          : "Unpaid"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-400 whitespace-nowrap hidden lg:table-cell">
                      {formatDateTimeBd(order.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${order.order_ref}`}
                        className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminPagination
        page={page}
        totalPages={totalPages}
        total={total}
        pageSize={pageSize}
        hrefForPage={hrefForPage}
      />
    </div>
  );
}
