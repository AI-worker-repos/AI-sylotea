import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getAllStock,
  getAllProductsAdmin,
  getAllCategoriesAdmin,
} from "@/shared/db/queries";
import StockEditor from "./StockEditor";
import ChangeRequestsPanel from "@/modules/admin/ui/ChangeRequestsPanel";
import { getCurrentAdmin, isManager, isStaff, isSuperAdmin } from "@/modules/admin/auth";

export const metadata: Metadata = { title: "Stock Management" };
export const dynamic = "force-dynamic";

function asBool(value: unknown, fallback = true): boolean {
  if (typeof value === "boolean") return value;
  if (value === 0 || value === "0") return false;
  if (value === 1 || value === "1") return true;
  return fallback;
}

function asIntOrNull(value: unknown): number | null {
  if (value == null) return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

export default async function AdminStockPage() {
  const admin = await getCurrentAdmin();
  if (
    !admin ||
    (!isSuperAdmin(admin) && !isManager(admin) && !isStaff(admin))
  ) {
    redirect("/admin");
  }
  const reviewMode = isSuperAdmin(admin) || isManager(admin);

  let fetchError = false;
  let matrix: Array<{
    product_id: number;
    product_name: string;
    category: string;
    category_label: string;
    variant_label: string;
    unit_price: number;
    stock_qty: number | null;
    is_available: boolean;
  }> = [];

  try {
    const [stockRows, dbProducts, dbCategories] = await Promise.all([
      getAllStock(),
      getAllProductsAdmin(),
      getAllCategoriesAdmin().catch(() => []),
    ]);

    const categoryLabel = Object.fromEntries(
      dbCategories.map((c) => [c.slug, `${c.emoji} ${c.label}`]),
    );

    const stockMap = new Map(
      stockRows.map((r) => [`${r.product_id}:${r.variant_label}`, r]),
    );

    const scopedProducts =
      isManager(admin) || isStaff(admin)
        ? dbProducts.filter((p) => p.owner_store_id === admin.storeId)
        : dbProducts;

    matrix = scopedProducts.flatMap((product) => {
      const variants = Array.isArray(product.variants) ? product.variants : [];
      return variants.map((variant) => {
        const key = `${product.id}:${variant.label}`;
        const row = stockMap.get(key);
        const priceRaw = variant.price;
        const unitPrice =
          typeof priceRaw === "number" && Number.isFinite(priceRaw)
            ? priceRaw
            : Number(priceRaw) || 0;

        return {
          product_id: product.id,
          product_name: String(product.name ?? ""),
          category: String(product.category_slug ?? ""),
          category_label:
            categoryLabel[product.category_slug] ??
            String(product.category_slug ?? ""),
          variant_label: String(variant.label ?? ""),
          unit_price: unitPrice,
          stock_qty: asIntOrNull(variant.stock_qty ?? row?.stock_qty ?? null),
          is_available: asBool(
            variant.is_available ?? row?.is_available ?? true,
            true,
          ),
        };
      });
    });
  } catch (err) {
    console.error("[admin/stock]", err);
    fetchError = true;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-dark)]">
          Stock Management
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Toggle availability and set stock quantities. Changes take effect on
          product pages after save.
        </p>
      </div>

      {fetchError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not load stock data. Check the database connection, then reload.
        </div>
      )}

      {reviewMode && (
        <ChangeRequestsPanel entity="stock" mode="review" />
      )}

      {!fetchError && <StockEditor initialRows={matrix} />}
    </div>
  );
}
