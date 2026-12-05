import Link from "next/link";
import {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS,
  type PageSizeOption,
} from "@/modules/admin/list-query";
import { ORDER_STATUSES, type OrderStatus } from "@/shared/db/schema";

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

type Props = {
  action: "/admin/orders" | "/admin/offline";
  q: string;
  from?: string;
  to?: string;
  pageSize: PageSizeOption;
  /** Online orders only */
  status?: OrderStatus;
  payment?: "unpaid" | "paid";
  showStatusFilters?: boolean;
  showPaymentFilters?: boolean;
  clearHref: string;
};

const fieldClass =
  "rounded-xl border border-[#e8eee4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]";

export default function OrderListFilters({
  action,
  q,
  from,
  to,
  pageSize,
  status,
  payment,
  showStatusFilters = false,
  showPaymentFilters = false,
  clearHref,
}: Props) {
  const hasFilters =
    Boolean(q) ||
    Boolean(from) ||
    Boolean(to) ||
    Boolean(status) ||
    Boolean(payment) ||
    pageSize !== DEFAULT_PAGE_SIZE;

  return (
    <div className="space-y-3 rounded-2xl border border-[#e8eee4] bg-white p-4">
      <form method="get" action={action} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block sm:col-span-2 lg:col-span-2">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              Search
            </span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Ref, phone, or customer name…"
              className={`w-full ${fieldClass}`}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              From date
            </span>
            <input
              type="date"
              name="from"
              defaultValue={from ?? ""}
              className={`w-full ${fieldClass}`}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              To date
            </span>
            <input
              type="date"
              name="to"
              defaultValue={to ?? ""}
              className={`w-full ${fieldClass}`}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          {showStatusFilters && (
            <label className="block min-w-[10rem]">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
                Status
              </span>
              <select
                name="status"
                defaultValue={status ?? ""}
                className={`w-full ${fieldClass}`}
              >
                <option value="">All statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
          )}

          {showPaymentFilters && (
            <label className="block min-w-[10rem]">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
                Payment
              </span>
              <select
                name="payment"
                defaultValue={payment ?? ""}
                className={`w-full ${fieldClass}`}
              >
                <option value="">All payments</option>
                <option value="unpaid">Unpaid (COD)</option>
                <option value="paid">Paid</option>
              </select>
            </label>
          )}

          <label className="block min-w-[8rem]">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              Per page
            </span>
            <select
              name="pageSize"
              defaultValue={pageSize}
              className={`w-full ${fieldClass}`}
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-2 pb-0.5">
            <button type="submit" className="btn-pill-primary px-5 py-2.5 text-sm">
              Apply filters
            </button>
            {hasFilters && (
              <Link href={clearHref} className="btn-pill-outline px-5 py-2.5 text-sm">
                Clear
              </Link>
            )}
          </div>
        </div>

        <p className="text-xs text-gray-400">
          Dates use Bangladesh time (GMT+6). Leave blank to include all dates.
        </p>
      </form>
    </div>
  );
}
