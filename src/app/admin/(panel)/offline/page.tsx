import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listOrders } from "@/shared/db/queries";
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
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listShipmentsWithOrderForStore } from "@/modules/orders/repository";

export const metadata: Metadata = { title: "Offline sales" };
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{
    page?: string;
    q?: string;
    from?: string;
    to?: string;
    pageSize?: string;
  }>;
}

export default async function AdminOfflineSalesPage({ searchParams }: Props) {
  const admin = await getCurrentAdmin();
  if (!admin || admin.kind !== "user") redirect("/admin/login");
  if (!can(admin.role, "offline.record")) redirect("/admin");

  if (!isSuperAdmin(admin)) {
    if (!admin.storeId) redirect("/admin");
    const rows = await listShipmentsWithOrderForStore(admin.storeId, {
      limit: 100,
    }).catch(() => []);
    const offline = rows.filter((r) => r.sale_channel === "offline");

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-dark)]">
              Offline sales
            </h1>
            <p className="mt-0.5 text-sm text-gray-500">
              In-store sales for your store · {offline.length} shown
            </p>
          </div>
          <Link href="/admin/offline/new" className="btn-pill-primary">
            + Record sale
          </Link>
        </div>
        <div className="rounded-2xl border border-[#e8eee4] bg-white">
          {offline.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-gray-400">
              No offline sales yet.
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
                    <th className="px-5 py-3 text-left hidden md:table-cell">Date</th>
                    <th className="px-5 py-3 text-left">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eee4]">
                  {offline.map((sale) => (
                    <tr key={sale.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3 font-mono font-semibold text-[var(--color-dark)]">
                        {sale.order_ref}
                      </td>
                      <td className="px-5 py-3 text-gray-700">{sale.customer_name}</td>
                      <td className="px-5 py-3 text-gray-500 hidden sm:table-cell">
                        {sale.customer_phone}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold">
                        {formatPrice(sale.subtotal)}
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-400 whitespace-nowrap hidden md:table-cell">
                        {formatDateTimeBd(sale.created_at)}
                      </td>
                      <td className="px-5 py-3">
                        <Link
                          href={`/admin/orders/${sale.order_ref}`}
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
      </div>
    );
  }

  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const from = parseDateParam(params.from);
  const to = parseDateParam(params.to);
  const pageSize = parsePageSize(params.pageSize);
  let page = parsePage(params.page);

  const listOpts = {
    saleChannel: "offline" as const,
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
    pageSize,
  };

  function hrefForPage(p: number) {
    return buildListUrl("/admin/offline", { ...filterState, page: p });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">
            Offline sales
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            In-store sales recorded by staff · {total} result
            {total !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/admin/orders"
            className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
          >
            ← Online orders
          </Link>
          <Link href="/admin/offline/new" className="btn-pill-primary">
            + Record sale
          </Link>
        </div>
      </div>

      <OrderListFilters
        action="/admin/offline"
        q={q}
        from={from}
        to={to}
        pageSize={pageSize}
        clearHref="/admin/offline"
      />

      <div className="rounded-2xl border border-[#e8eee4] bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-gray-400">
            No offline sales match the current filters.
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
                  <th className="px-5 py-3 text-left hidden md:table-cell">Date</th>
                  <th className="px-5 py-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eee4]">
                {rows.map((sale) => (
                  <tr key={sale.order_ref} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono font-semibold text-[var(--color-dark)]">
                      {sale.order_ref}
                    </td>
                    <td className="px-5 py-3 text-gray-700">{sale.customer_name}</td>
                    <td className="px-5 py-3 text-gray-500 hidden sm:table-cell">
                      <a
                        href={`tel:${sale.customer_phone}`}
                        className="hover:text-[var(--color-primary)]"
                      >
                        {sale.customer_phone}
                      </a>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">
                      {formatPrice(sale.total)}
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-400 whitespace-nowrap hidden md:table-cell">
                      {formatDateTimeBd(sale.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${sale.order_ref}`}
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
