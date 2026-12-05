import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAllProductsAdmin, getActiveCategories } from "@/shared/db/queries";
import OfflineSaleForm from "../OfflineSaleForm";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listStores } from "@/modules/admin/repository";
import { isProductSellable } from "@/modules/catalog/sellability";

export const metadata: Metadata = { title: "Record offline sale" };
export const dynamic = "force-dynamic";

export default async function NewOfflineSalePage() {
  const admin = await getCurrentAdmin();
  if (!admin || admin.kind !== "user") redirect("/admin/login");
  if (!can(admin.role, "offline.record")) redirect("/admin");

  const [products, categories, stores] = await Promise.all([
    getAllProductsAdmin().catch(() => []),
    getActiveCategories().catch(() => []),
    isSuperAdmin(admin) ? listStores().catch(() => []) : Promise.resolve([]),
  ]);

  const storeId = isSuperAdmin(admin) ? null : admin.storeId;
  if (!isSuperAdmin(admin) && !storeId) redirect("/admin");

  const scoped = products.filter((p) => {
    if (!isProductSellable(p) && p.publish_state !== "live") {
      // Allow live products; offline can also sell live catalog items
    }
    if (p.publish_state !== "live") return false;
    if (storeId != null) return p.owner_store_id === storeId;
    return true;
  });

  const catalog = scoped.map((p) => ({
    id: p.id,
    name: p.name,
    category_slug: p.category_slug,
    ownerStoreId: p.owner_store_id,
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

  const storeOptions = isSuperAdmin(admin)
    ? stores.map((s) => ({ id: s.id, name: s.name }))
    : [{ id: storeId!, name: admin.storeName ?? "Your store" }];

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

      <OfflineSaleForm
        products={catalog}
        categories={cats}
        stores={storeOptions}
        defaultStoreId={storeId ?? storeOptions[0]?.id}
        lockStore={!isSuperAdmin(admin)}
      />
    </div>
  );
}
