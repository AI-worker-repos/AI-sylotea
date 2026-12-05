import type { Metadata } from "next";
import Link from "next/link";
import { getAllProducts, getActiveCategories } from "@/shared/db/queries";
import OfflineSaleForm from "../OfflineSaleForm";

export const metadata: Metadata = { title: "Record offline sale" };
export const dynamic = "force-dynamic";

export default async function NewOfflineSalePage() {
  const [products, categories] = await Promise.all([
    getAllProducts().catch(() => []),
    getActiveCategories().catch(() => []),
  ]);

  const catalog = products.map((p) => ({
    id: p.id,
    name: p.name,
    category_slug: p.category_slug,
    variants: p.variants.map((v) => ({
      label: v.label,
      price: v.price,
      is_available: v.is_available,
      stock_qty: v.stock_qty ?? null,
    })),
  }));

  const cats = categories.map((c) => ({
    slug: c.slug,
    label: `${c.emoji} ${c.label}`,
  }));

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/offline"
          className="text-sm text-gray-400 hover:text-[var(--color-primary)] transition-colors"
        >
          ← Back to offline sales
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-dark)]">
          Record offline sale
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          In-store sale — stock is deducted; recorded as paid and delivered.
        </p>
      </div>

      <OfflineSaleForm products={catalog} categories={cats} />
    </div>
  );
}