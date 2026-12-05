"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/shared/lib/money";
import { MAX_LINE_QTY } from "@/shared/lib/totals";

const BD_PHONE_RE = /^(?:\+?880|0)?1[3-9]\d{8}$/;

export interface CatalogOption {
  id: number;
  name: string;
  category_slug: string;
  ownerStoreId?: number;
  variants: Array<{
    label: string;
    price: number;
    is_available: boolean;
    stock_qty: number | null;
  }>;
}

export interface CategoryOption {
  slug: string;
  label: string;
}

export interface StoreOption {
  id: number;
  name: string;
}

interface LineDraft {
  key: string;
  category: string;
  productId: number | "";
  variantLabel: string;
  qty: number;
}

interface Props {
  products: CatalogOption[];
  categories: CategoryOption[];
  stores: StoreOption[];
  defaultStoreId?: number;
  lockStore?: boolean;
}

function newLineKey() {
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function OfflineSaleForm({
  products,
  categories,
  stores,
  defaultStoreId,
  lockStore = false,
}: Props) {
  const router = useRouter();
  const [storeId, setStoreId] = useState<number | "">(
    defaultStoreId ?? stores[0]?.id ?? "",
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [orderNote, setOrderNote] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([
    { key: newLineKey(), category: "", productId: "", variantLabel: "", qty: 1 },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const storeProducts = useMemo(() => {
    if (typeof storeId !== "number") return products;
    return products.filter(
      (p) => p.ownerStoreId == null || p.ownerStoreId === storeId,
    );
  }, [products, storeId]);

  const productsByCategory = useMemo(() => {
    const map = new Map<string, CatalogOption[]>();
    for (const p of storeProducts) {
      const list = map.get(p.category_slug) ?? [];
      list.push(p);
      map.set(p.category_slug, list);
    }
    return map;
  }, [storeProducts]);

  function updateLine(key: string, patch: Partial<LineDraft>) {
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...patch } : l)),
    );
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      { key: newLineKey(), category: "", productId: "", variantLabel: "", qty: 1 },
    ]);
  }

  function removeLine(key: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((l) => l.key !== key)));
  }

  const pricedPreview = useMemo(() => {
    return lines.map((l) => {
      const product =
        typeof l.productId === "number"
          ? storeProducts.find((p) => p.id === l.productId)
          : undefined;
      const variant = product?.variants.find((v) => v.label === l.variantLabel);
      const unit = variant?.price ?? 0;
      return {
        ...l,
        productName: product?.name ?? "",
        unitPrice: unit,
        lineTotal: unit * l.qty,
      };
    });
  }, [lines, storeProducts]);

  const subtotal = pricedPreview.reduce((s, l) => s + l.lineTotal, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (typeof storeId !== "number") {
      setError("Choose a store.");
      return;
    }

    const name = customerName.trim();
    const phone = customerPhone.trim().replace(/[\s\-()]/g, "");
    if (name.length < 2) {
      setError("Customer name is required.");
      return;
    }
    if (!BD_PHONE_RE.test(phone)) {
      setError("Enter a valid Bangladeshi mobile number.");
      return;
    }

    const payloadLines = lines
      .filter((l) => typeof l.productId === "number" && l.variantLabel)
      .map((l) => ({
        productId: l.productId as number,
        variantLabel: l.variantLabel,
        qty: l.qty,
      }));

    if (payloadLines.length === 0) {
      setError("Add at least one product line.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/offline-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: name,
          customer_phone: phone,
          customer_email: customerEmail.trim(),
          customer_address: customerAddress.trim(),
          order_note: orderNote.trim(),
          storeId,
          lines: payloadLines,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; orderRef?: string; error?: string };
      if (!res.ok || !data.ok || !data.orderRef) {
        setError(data.error ?? "Failed to record sale.");
        return;
      }
      router.push(`/admin/orders/${data.orderRef}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-[#e8eee4] bg-white p-5 space-y-4">
        <h2 className="font-bold text-[var(--color-dark)]">Store</h2>
        <select
          required
          disabled={lockStore || stores.length <= 1}
          value={storeId}
          onChange={(e) => {
            setStoreId(Number(e.target.value));
            setLines([
              {
                key: newLineKey(),
                category: "",
                productId: "",
                variantLabel: "",
                qty: 1,
              },
            ]);
          }}
          className="w-full max-w-md rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)] disabled:bg-gray-50"
        >
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </section>

      <section className="rounded-2xl border border-[#e8eee4] bg-white p-5 space-y-4">
        <h2 className="font-bold text-[var(--color-dark)]">Customer</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
              placeholder="Customer name"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">
              Phone <span className="text-red-500">*</span>
            </label>
            <input
              required
              inputMode="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
              placeholder="01XXXXXXXXX"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">Email (optional)</label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold">Address (optional)</label>
            <input
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
              placeholder="Leave blank for in-store"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold">Comment (optional)</label>
          <textarea
            rows={2}
            value={orderNote}
            onChange={(e) => setOrderNote(e.target.value)}
            className="w-full rounded-xl border border-[#e8eee4] px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
            placeholder="Payment method, notes…"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-[#e8eee4] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-bold text-[var(--color-dark)]">Sale lines</h2>
          <button
            type="button"
            onClick={addLine}
            className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
          >
            + Add line
          </button>
        </div>

        <div className="space-y-4">
          {lines.map((line) => {
            const catProducts =
              line.category !== ""
                ? (productsByCategory.get(line.category) ?? [])
                : products;
            const product =
              typeof line.productId === "number"
                ? storeProducts.find((p) => p.id === line.productId)
                : undefined;
            const variants = product?.variants ?? [];
            const preview = pricedPreview.find((p) => p.key === line.key);

            return (
              <div
                key={line.key}
                className="grid gap-2 rounded-xl border border-[#e8eee4] bg-[var(--color-light)] p-3 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-gray-500">Category</label>
                  <select
                    value={line.category}
                    onChange={(e) =>
                      updateLine(line.key, {
                        category: e.target.value,
                        productId: "",
                        variantLabel: "",
                      })
                    }
                    className="w-full rounded-lg border border-[#e8eee4] bg-white px-2 py-2 text-sm"
                  >
                    <option value="">All</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <label className="mb-1 block text-xs font-semibold text-gray-500">Product</label>
                  <select
                    required
                    value={line.productId === "" ? "" : String(line.productId)}
                    onChange={(e) => {
                      const id = e.target.value ? Number(e.target.value) : "";
                      const p =
                        typeof id === "number"
                          ? storeProducts.find((x) => x.id === id)
                          : undefined;
                      updateLine(line.key, {
                        productId: id,
                        variantLabel: p?.variants[0]?.label ?? "",
                        category: p?.category_slug ?? line.category,
                      });
                    }}
                    className="w-full rounded-lg border border-[#e8eee4] bg-white px-2 py-2 text-sm"
                  >
                    <option value="">Select product</option>
                    {catProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-gray-500">Variant</label>
                  <select
                    required
                    value={line.variantLabel}
                    onChange={(e) => updateLine(line.key, { variantLabel: e.target.value })}
                    className="w-full rounded-lg border border-[#e8eee4] bg-white px-2 py-2 text-sm"
                    disabled={!product}
                  >
                    <option value="">Size</option>
                    {variants.map((v) => (
                      <option key={v.label} value={v.label}>
                        {v.label} — {formatPrice(v.price)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-1">
                  <label className="mb-1 block text-xs font-semibold text-gray-500">Qty</label>
                  <input
                    type="number"
                    min={1}
                    max={MAX_LINE_QTY}
                    value={line.qty}
                    onChange={(e) =>
                      updateLine(line.key, {
                        qty: Math.max(1, Math.min(MAX_LINE_QTY, parseInt(e.target.value, 10) || 1)),
                      })
                    }
                    className="w-full rounded-lg border border-[#e8eee4] bg-white px-2 py-2 text-sm"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                  <span className="text-sm font-semibold text-[var(--color-dark)]">
                    {preview && preview.unitPrice > 0 ? formatPrice(preview.lineTotal) : "—"}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeLine(line.key)}
                    disabled={lines.length <= 1}
                    className="rounded-lg px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-[#e8eee4] pt-4">
          <span className="text-sm text-gray-500">Subtotal (no delivery)</span>
          <span className="text-xl font-bold text-[var(--color-dark)]">
            {formatPrice(subtotal)}
          </span>
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving} className="btn-pill-primary disabled:opacity-60">
          {saving ? "Saving…" : "Record offline sale"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/offline")}
          className="btn-pill-outline"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
