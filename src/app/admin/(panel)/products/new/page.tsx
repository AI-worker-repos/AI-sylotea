import Link from "next/link";
import { redirect } from "next/navigation";
import ProductForm from "../ProductForm";
import { getAllCategoriesAdmin } from "@/shared/db/queries";
import { getCurrentAdmin, isManager, isSuperAdmin } from "@/modules/admin/auth";
import { listStores } from "@/modules/admin/repository";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  const admin = await getCurrentAdmin();
  if (!admin || (!isSuperAdmin(admin) && !isManager(admin))) {
    redirect("/admin/products");
  }
  const dbCategories = await getAllCategoriesAdmin().catch(() => []);
  const allStores = await listStores().catch(() => []);
  const stores = isSuperAdmin(admin)
    ? allStores.map((s) => ({ id: s.id, name: s.name }))
    : allStores
        .filter((s) => s.id === admin.storeId)
        .map((s) => ({ id: s.id, name: s.name }));
  const categories = dbCategories.map((c) => ({
    slug: c.slug,
    label: c.is_active ? c.label : `${c.label} (inactive)`,
    emoji: c.emoji,
  }));

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/products"
          className="text-sm text-gray-400 hover:text-[var(--color-primary)] transition-colors"
        >
          ← Back to products
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-dark)]">
          {isManager(admin) ? "New draft product" : "Add Product"}
        </h1>
        {isManager(admin) && (
          <p className="mt-1 text-sm text-gray-500">
            Drafts stay hidden until you submit for publish and an admin approves.
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-white p-6">
        <ProductForm
          categories={categories}
          stores={stores}
          initialValues={
            stores.length === 1
              ? { owner_store_id: String(stores[0].id) }
              : undefined
          }
        />
      </div>
    </div>
  );
}
