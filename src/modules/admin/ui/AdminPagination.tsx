import Link from "next/link";
import { paginationWindow } from "@/modules/admin/list-query";

type Props = {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  /** Build href for a 1-based page number */
  hrefForPage: (page: number) => string;
};

export default function AdminPagination({
  page,
  totalPages,
  total,
  pageSize,
  hrefForPage,
}: Props) {
  if (total === 0) return null;

  const safePage = Math.min(Math.max(1, page), Math.max(1, totalPages));
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, total);
  const window = paginationWindow(safePage, totalPages);

  return (
    <nav
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      aria-label="Pagination"
    >
      <p className="text-sm text-gray-500">
        Showing{" "}
        <span className="font-semibold text-[var(--color-dark)]">
          {from}–{to}
        </span>{" "}
        of <span className="font-semibold text-[var(--color-dark)]">{total}</span>
      </p>

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            href={hrefForPage(safePage - 1)}
            aria-disabled={safePage <= 1}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              safePage <= 1
                ? "pointer-events-none border-[#e8eee4] text-gray-300"
                : "border-[#e8eee4] text-gray-700 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            }`}
          >
            Previous
          </Link>

          {window.map((item, i) =>
            item === "ellipsis" ? (
              <span
                key={`e-${i}`}
                className="px-1.5 text-xs text-gray-400"
                aria-hidden
              >
                …
              </span>
            ) : (
              <Link
                key={item}
                href={hrefForPage(item)}
                aria-current={item === safePage ? "page" : undefined}
                className={`min-w-9 rounded-xl border px-2.5 py-2 text-center text-xs font-semibold transition-colors ${
                  item === safePage
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                    : "border-[#e8eee4] text-gray-700 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                }`}
              >
                {item}
              </Link>
            ),
          )}

          <Link
            href={hrefForPage(safePage + 1)}
            aria-disabled={safePage >= totalPages}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              safePage >= totalPages
                ? "pointer-events-none border-[#e8eee4] text-gray-300"
                : "border-[#e8eee4] text-gray-700 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            }`}
          >
            Next
          </Link>
        </div>
      )}
    </nav>
  );
}
