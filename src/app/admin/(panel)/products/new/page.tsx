import Link from "next/link";
import { redirect } from "next/navigation";
import ProductForm from "../ProductForm";
import { getAllCategoriesAdmin } from "@/shared/db/queries";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { listStores } from "@/modules/admin/repository";

export default async function NewProductPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin)) redirect("/admin/products");
  const dbCategories = await getAllCategoriesAdmin().catch(() => []);
  const stores = (await listStores().catch(() => [])).map((s) => ({ id: s.id, name: s.name }));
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
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-dark)]">Add Product</h1>
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-white p-6">
        <ProductForm categories={categories} stores={stores} />
      </div>
    </div>
  );
}
