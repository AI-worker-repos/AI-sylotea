/** Shared helpers for admin order / offline list URLs and date filters (BD wall clock). */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100] as const;
export type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number];
export const DEFAULT_PAGE_SIZE: PageSizeOption = 25;

export function parsePage(raw: string | undefined): number {
  const n = parseInt(raw ?? "1", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function parsePageSize(raw: string | undefined): PageSizeOption {
  const n = parseInt(raw ?? String(DEFAULT_PAGE_SIZE), 10);
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(n)
    ? (n as PageSizeOption)
    : DEFAULT_PAGE_SIZE;
}

/** Accepts YYYY-MM-DD only; returns undefined if invalid. */
export function parseDateParam(raw: string | undefined): string | undefined {
  const v = (raw ?? "").trim();
  if (!DATE_RE.test(v)) return undefined;
  const d = new Date(`${v}T00:00:00+06:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  return v;
}

/** Exclusive end bound: day after `to` at 00:00:00 (BD). */
export function dayAfter(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00+06:00`);
  d.setTime(d.getTime() + 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildListUrl(
  basePath: string,
  params: Record<string, string | number | undefined | null>,
): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (key === "page" && Number(value) <= 1) continue;
    if (key === "pageSize" && Number(value) === DEFAULT_PAGE_SIZE) continue;
    sp.set(key, String(value));
  }
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Compact page window around current (e.g. 1 … 4 5 6 … 20). */
export function paginationWindow(
  current: number,
  totalPages: number,
  radius = 2,
): Array<number | "ellipsis"> {
  if (totalPages <= 1) return [1];
  const pages = new Set<number>();
  pages.add(1);
  pages.add(totalPages);
  for (let i = current - radius; i <= current + radius; i++) {
    if (i >= 1 && i <= totalPages) pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const out: Array<number | "ellipsis"> = [];
  let prev = 0;
  for (const p of sorted) {
    if (prev && p - prev > 1) out.push("ellipsis");
    out.push(p);
    prev = p;
  }
  return out;
}
