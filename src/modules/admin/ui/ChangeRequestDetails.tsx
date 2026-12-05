"use client";

import type { ReactNode } from "react";
import { formatPrice } from "@/shared/lib/money";
import { parseChangePayload } from "@/modules/admin/ui/parseChangePayload";

type Entity = "product" | "category" | "stock";
type Action = "create" | "update" | "delete";

type Props = {
  entity: Entity;
  action: Action;
  payloadRaw: unknown;
  /** product_id → display name for stock rows */
  productNames?: Record<number, string>;
};

const ACTION_COPY: Record<Action, { title: string; tone: string }> = {
  create: {
    title: "Add new",
    tone: "border-green-200 bg-green-50 text-green-800",
  },
  update: {
    title: "Update",
    tone: "border-blue-200 bg-blue-50 text-blue-800",
  },
  delete: {
    title: "Delete",
    tone: "border-red-200 bg-red-50 text-red-800",
  },
};

const ENTITY_LABEL: Record<Entity, string> = {
  product: "product",
  category: "category",
  stock: "stock",
};

const STOCK_PREVIEW_LIMIT = 25;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function str(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "object") return null;
  const s = String(value).trim();
  return s.length ? s : null;
}

function boolLabel(value: unknown): string | null {
  if (typeof value !== "boolean") return null;
  return value ? "Yes" : "No";
}

function normalizeAction(action: string): Action {
  if (action === "create" || action === "update" || action === "delete") {
    return action;
  }
  return "update";
}

function normalizeEntity(entity: string): Entity {
  if (entity === "product" || entity === "category" || entity === "stock") {
    return entity;
  }
  return "product";
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  if (children == null || children === "") return null;
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-[var(--color-dark)]">{children}</dd>
    </div>
  );
}

function CategoryDetails({
  action,
  data,
}: {
  action: Action;
  data: Record<string, unknown>;
}) {
  if (action === "delete") {
    return (
      <dl className="space-y-2">
        <Field label="Category">
          {str(data.label) ?? str(data.slug) ?? "This category"}
        </Field>
        {str(data.slug) && <Field label="URL slug">{str(data.slug)}</Field>}
        <p className="text-sm text-red-700">
          Approving will remove this category from the store (only if it has no
          products).
        </p>
      </dl>
    );
  }

  return (
    <dl className="space-y-2">
      <Field label="Name">
        {(str(data.emoji) ? `${str(data.emoji)} ` : "") + (str(data.label) ?? "—")}
      </Field>
      <Field label="URL slug">{str(data.slug)}</Field>
      <Field label="Description">{str(data.description)}</Field>
      <Field label="Sort order">
        {typeof data.sort_order === "number" ? data.sort_order : null}
      </Field>
      <Field label="Visible in shop">{boolLabel(data.is_active)}</Field>
      {str(data.image_url) && (
        <Field label="Image">
          <a
            href={str(data.image_url)!}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--color-primary)] hover:underline"
          >
            View image
          </a>
        </Field>
      )}
    </dl>
  );
}

function ProductDetails({
  action,
  data,
}: {
  action: Action;
  data: Record<string, unknown>;
}) {
  if (action === "delete") {
    return (
      <dl className="space-y-2">
        <Field label="Product">
          {str(data.name) ?? str(data.slug) ?? "This product"}
        </Field>
        {str(data.slug) && <Field label="URL slug">{str(data.slug)}</Field>}
        <p className="text-sm text-red-700">
          Approving will permanently remove this product and its sizes from the
          shop.
        </p>
      </dl>
    );
  }

  const variants = Array.isArray(data.variants) ? data.variants : [];

  return (
    <div className="space-y-3">
      <dl className="space-y-2">
        <Field label="Product name">{str(data.name)}</Field>
        <Field label="URL slug">{str(data.slug)}</Field>
        <Field label="Category">{str(data.category_slug)}</Field>
        <Field label="Description">{str(data.description)}</Field>
        <Field label="Featured on home">{boolLabel(data.is_featured)}</Field>
        <Field label="Visible in shop">{boolLabel(data.is_active)}</Field>
        <Field label="Sort order">
          {typeof data.sort_order === "number" ? data.sort_order : null}
        </Field>
        {str(data.image_url) && (
          <Field label="Image">
            <a
              href={str(data.image_url)!}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--color-primary)] hover:underline"
            >
              View image
            </a>
          </Field>
        )}
      </dl>

      {variants.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-gray-400">
            Sizes & prices
          </p>
          <div className="overflow-hidden rounded-xl border border-[#e8eee4] bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[var(--color-light)] text-left text-xs uppercase tracking-wide text-gray-500">
                  <th className="px-3 py-2 font-semibold">Size</th>
                  <th className="px-3 py-2 font-semibold">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8eee4]">
                {variants.map((raw, i) => {
                  const v = asRecord(raw) ?? {};
                  const price =
                    typeof v.price === "number"
                      ? v.price
                      : typeof v.price === "string" && v.price.trim() !== ""
                        ? Number(v.price)
                        : NaN;
                  return (
                    <tr key={`${str(v.label) ?? i}`}>
                      <td className="px-3 py-2">{str(v.label) ?? "—"}</td>
                      <td className="px-3 py-2 font-semibold">
                        {Number.isFinite(price) ? formatPrice(price) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StockDetails({
  data,
  productNames,
}: {
  data: Record<string, unknown>;
  productNames?: Record<number, string>;
}) {
  const rows = Array.isArray(data.rows) ? data.rows : [];
  if (rows.length === 0) {
    return <p className="text-sm text-gray-500">No stock changes listed.</p>;
  }

  const visible = rows.slice(0, STOCK_PREVIEW_LIMIT);
  const hidden = rows.length - visible.length;

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-[#e8eee4] bg-white">
        <table className="w-full min-w-[28rem] text-sm">
          <thead>
            <tr className="bg-[var(--color-light)] text-left text-xs uppercase tracking-wide text-gray-500">
              <th className="px-3 py-2 font-semibold">Product</th>
              <th className="px-3 py-2 font-semibold">Size</th>
              <th className="px-3 py-2 font-semibold">Quantity</th>
              <th className="px-3 py-2 font-semibold">Available</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e8eee4]">
            {visible.map((raw, i) => {
              const row = asRecord(raw) ?? {};
              const productId =
                typeof row.product_id === "number"
                  ? row.product_id
                  : typeof row.product_id === "string"
                    ? Number(row.product_id)
                    : NaN;
              const name = Number.isFinite(productId)
                ? (productNames?.[productId] ?? `Product #${productId}`)
                : "Unknown product";
              const qty =
                row.stock_qty === null
                  ? "Uncounted (always in stock)"
                  : typeof row.stock_qty === "number"
                    ? String(row.stock_qty)
                    : "—";
              return (
                <tr key={`${productId}-${str(row.variant_label)}-${i}`}>
                  <td className="px-3 py-2">{name}</td>
                  <td className="px-3 py-2">{str(row.variant_label) ?? "—"}</td>
                  <td className="px-3 py-2">{qty}</td>
                  <td className="px-3 py-2">
                    {typeof row.is_available === "boolean" ? (
                      <span
                        className={
                          row.is_available
                            ? "font-semibold text-green-700"
                            : "font-semibold text-red-700"
                        }
                      >
                        {row.is_available ? "In stock" : "Out of stock"}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hidden > 0 && (
        <p className="text-xs text-gray-500">
          Showing first {STOCK_PREVIEW_LIMIT} of {rows.length} size changes.
          Approving still applies all of them.
        </p>
      )}
    </div>
  );
}

export function changeRequestHeadline(
  entity: string,
  action: string,
  payloadRaw: unknown,
): string {
  const e = normalizeEntity(entity);
  const a = normalizeAction(action);
  try {
    const data = parseChangePayload(payloadRaw);
    if (e === "stock") {
      const rows = Array.isArray(data.rows) ? data.rows.length : 0;
      return `Update stock for ${rows} size${rows === 1 ? "" : "s"}`;
    }
    if (a === "delete") {
      return `Delete ${ENTITY_LABEL[e]}: ${str(data.name) ?? str(data.label) ?? str(data.slug) ?? "item"}`;
    }
    if (a === "create") {
      return `Add ${ENTITY_LABEL[e]}: ${str(data.name) ?? str(data.label) ?? str(data.slug) ?? "new item"}`;
    }
    return `Update ${ENTITY_LABEL[e]}: ${str(data.name) ?? str(data.label) ?? str(data.slug) ?? "item"}`;
  } catch {
    return `${ACTION_COPY[a].title} ${ENTITY_LABEL[e]}`;
  }
}

export default function ChangeRequestDetails({
  entity,
  action,
  payloadRaw,
  productNames,
}: Props) {
  const e = normalizeEntity(entity);
  const a = normalizeAction(action);
  const data = parseChangePayload(payloadRaw);
  const badge = ACTION_COPY[a];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${badge.tone}`}
        >
          {badge.title} {ENTITY_LABEL[e]}
        </span>
        <span className="text-xs text-gray-500">
          What will be applied if you approve
        </span>
      </div>

      {e === "category" && <CategoryDetails action={a} data={data} />}
      {e === "product" && <ProductDetails action={a} data={data} />}
      {e === "stock" && (
        <StockDetails data={data} productNames={productNames} />
      )}
    </div>
  );
}
