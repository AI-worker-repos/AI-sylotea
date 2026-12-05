"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/shared/lib/money";

interface StockRow {
  product_id: number;
  product_name: string;
  category: string;
  category_label: string;
  variant_label: string;
  unit_price: number;
  /** null = uncounted (in stock, no deduction) */
  stock_qty: number | null;
  is_available: boolean;
}

interface Props {
  initialRows: StockRow[];
  submitForApproval?: boolean;
}

const LOW_STOCK_THRESHOLD = 5;

function rowKey(r: Pick<StockRow, "product_id" | "variant_label">) {
  return `${r.product_id}:${r.variant_label}`;
}

export default function StockEditor({
  initialRows,
  submitForApproval = false,
}: Props) {
  const [rows, setRows] = useState<StockRow[]>(initialRows);
  const [baseline, setBaseline] = useState(() =>
    Object.fromEntries(initialRows.map((r) => [rowKey(r), { ...r }])),
  );
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [lowOnly, setLowOnly] = useState(false);

  const dirtyKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const row of rows) {
      const key = rowKey(row);
      const orig = baseline[key];
      if (
        !orig ||
        orig.stock_qty !== row.stock_qty ||
        orig.is_available !== row.is_available
      ) {
        keys.add(key);
      }
    }
    return keys;
  }, [rows, baseline]);

  const dirty = dirtyKeys.size > 0;

  const updateRow = useCallback(
    (productId: number, variantLabel: string, patch: Partial<StockRow>) => {
      setRows((prev) =>
        prev.map((r) =>
          r.product_id === productId && r.variant_label === variantLabel
            ? { ...r, ...patch }
            : r,
        ),
      );
      setMsg(null);
    },
    [],
  );

  function handleQtyChange(productId: number, variantLabel: string, rawValue: string) {
    const trimmed = rawValue.trim();
    if (trimmed === "" || trimmed === "-") {
      updateRow(productId, variantLabel, { stock_qty: null });
      return;
    }
    const n = parseInt(trimmed, 10);
    if (!isNaN(n) && n >= 0) {
      if (n === 0) {
        updateRow(productId, variantLabel, { stock_qty: 0, is_available: false });
      } else {
        // Keep current availability when raising qty above 0 — never send undefined
        updateRow(productId, variantLabel, { stock_qty: n });
      }
    }
  }

  function handleAvailableToggle(productId: number, variantLabel: string, checked: boolean) {
    const row = rows.find(
      (r) => r.product_id === productId && r.variant_label === variantLabel,
    );
    if (checked && row?.stock_qty === 0) {
      updateRow(productId, variantLabel, { is_available: true, stock_qty: null });
    } else {
      updateRow(productId, variantLabel, { is_available: checked });
    }
  }

  async function handleSave() {
    setSaving(true);
    setMsg(null);
    setError(null);

    const dirtyRows = rows.filter((r) => dirtyKeys.has(rowKey(r)));
    if (dirtyRows.length === 0) {
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: dirtyRows.map((r) => ({
            product_id: r.product_id,
            variant_label: r.variant_label,
            stock_qty: r.stock_qty,
            is_available: r.is_available,
          })),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        pending?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Failed to save. Please try again.");
      } else if (data.pending) {
        setMsg(
          data.message ??
            "Stock changes submitted for Super Admin approval. Live stock is unchanged.",
        );
        setBaseline((prev) => {
          const next = { ...prev };
          for (const r of dirtyRows) next[rowKey(r)] = { ...r };
          return next;
        });
      } else {
        setMsg(`Saved ${dirtyRows.length} change${dirtyRows.length !== 1 ? "s" : ""}.`);
        setBaseline((prev) => {
          const next = { ...prev };
          for (const r of dirtyRows) next[rowKey(r)] = { ...r };
          return next;
        });
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q && !r.product_name.toLowerCase().includes(q)) return false;
      if (lowOnly) {
        const isLow =
          !r.is_available ||
          (r.stock_qty !== null && r.stock_qty <= LOW_STOCK_THRESHOLD);
        if (!isLow) return false;
      }
      return true;
    });
  }, [rows, search, lowOnly]);

  const byCategory = visibleRows.reduce<Record<string, StockRow[]>>((acc, row) => {
    const key = row.category_label || row.category;
    if (!acc[key]) acc[key] = [];
    acc[key]!.push(row);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {submitForApproval && (
        <div className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm text-gray-600">
          You are signed in as Staff. Saving will submit stock changes for Super
          Admin approval. Live stock will not change until approved.
        </div>
      )}
      <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e8eee4] bg-white px-4 py-3 shadow-sm sm:px-5">
        <div className="text-sm text-gray-500">
          {dirty ? (
            <span className="font-semibold text-orange-600">
              {dirtyKeys.size} unsaved change{dirtyKeys.size !== 1 ? "s" : ""}
            </span>
          ) : (
            <span>All changes saved</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {msg && <span className="text-xs text-green-600">{msg}</span>}
          {error && <span className="max-w-full break-words text-xs text-red-600">{error}</span>}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !dirty}
            className="btn-pill-primary py-2 px-5 text-sm disabled:opacity-60"
          >
            {saving
              ? "Saving…"
              : submitForApproval
                ? "Submit for approval"
                : "Save changes"}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product name…"
          className="min-w-[180px] flex-1 rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        />
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm select-none">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
            className="accent-[var(--color-primary)]"
          />
          Low / unavailable only
        </label>
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] px-5 py-3 text-xs text-gray-500">
        <strong className="text-[var(--color-dark)]">Stock qty rules:</strong>
        {" "}Blank = uncounted (always in stock) ·
        {" "}0 = out of stock ·
        {" "}Number &gt; 0 = counted, orders reduce it.
      </div>

      {Object.keys(byCategory).length === 0 ? (
        <div className="rounded-2xl border border-[#e8eee4] bg-white px-6 py-12 text-center text-sm text-gray-400">
          No stock rows match these filters.
        </div>
      ) : (
        Object.entries(byCategory).map(([categoryLabel, categoryRows]) => (
          <div key={categoryLabel} className="rounded-2xl border border-[#e8eee4] bg-white">
            <div className="border-b border-[#e8eee4] px-5 py-3">
              <h2 className="font-bold text-[var(--color-dark)]">{categoryLabel}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#e8eee4] text-xs font-semibold uppercase tracking-wider text-gray-400">
                    <th className="px-5 py-3 text-left">Product</th>
                    <th className="px-5 py-3 text-left">Variant</th>
                    <th className="px-5 py-3 text-right">Price</th>
                    <th className="px-5 py-3 text-center">Available</th>
                    <th className="px-5 py-3 text-right">Stock qty</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8eee4]">
                  {categoryRows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      className={`hover:bg-gray-50 ${!row.is_available ? "opacity-60" : ""} ${
                        dirtyKeys.has(rowKey(row)) ? "bg-orange-50/40" : ""
                      }`}
                    >
                      <td className="px-5 py-3 font-semibold text-[var(--color-dark)]">
                        <Link
                          href={`/admin/products/${row.product_id}`}
                          className="hover:text-[var(--color-primary)] hover:underline"
                        >
                          {row.product_name}
                        </Link>
                      </td>
                      <td className="px-5 py-3 text-gray-500">{row.variant_label}</td>
                      <td className="px-5 py-3 text-right text-gray-600">
                        {formatPrice(row.unit_price)}
                      </td>
                      <td className="px-5 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={row.is_available}
                          onChange={(e) =>
                            handleAvailableToggle(
                              row.product_id,
                              row.variant_label,
                              e.target.checked,
                            )
                          }
                          className="h-4 w-4 cursor-pointer accent-[var(--color-primary)]"
                          aria-label={`${row.product_name} ${row.variant_label} available`}
                        />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={99999}
                          placeholder="Not counted"
                          value={row.stock_qty === null ? "" : String(row.stock_qty)}
                          onChange={(e) =>
                            handleQtyChange(row.product_id, row.variant_label, e.target.value)
                          }
                          className="w-28 rounded-lg border border-[#e8eee4] bg-[var(--color-light)] px-2 py-1 text-right text-sm placeholder:text-gray-400 focus:border-[var(--color-primary)] focus:outline-none"
                          aria-label={`${row.product_name} ${row.variant_label} stock qty`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
