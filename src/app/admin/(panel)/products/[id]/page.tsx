import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getProductById, getAllCategoriesAdmin } from "@/shared/db/queries";
import ProductForm from "../ProductForm";
import type { ProductFormValues } from "../ProductForm";
import { getCurrentAdmin, isManager, isSuperAdmin } from "@/modules/admin/auth";
import { listStores } from "@/modules/admin/repository";
import { canReadProduct } from "@/modules/admin/scope";
import ProductLifecycleActions from "@/modules/admin/ui/ProductLifecycleActions";
import ManagerEditClient from "../ManagerEditClient";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: Props) {
  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (isNaN(id)) notFound();

  const admin = await getCurrentAdmin();
  if (!admin || (!isSuperAdmin(admin) && !isManager(admin))) {
    redirect("/admin/products");
  }

  const [product, dbCategories, storeRows] = await Promise.all([
    getProductById(id).catch(() => null),
    getAllCategoriesAdmin().catch(() => []),
    listStores().catch(() => []),
  ]);
  if (!product) notFound();
  if (
    !canReadProduct(
      { role: admin.role, storeId: admin.storeId },
      product.owner_store_id,
    )
  ) {
    notFound();
  }

  const categories = dbCategories.map((c) => ({
    slug: c.slug,
    label: c.is_active ? c.label : `${c.label} (inactive)`,
    emoji: c.emoji,
  }));

  const initialValues: ProductFormValues = {
    slug: product.slug,
    name: product.name,
    description: product.description ?? "",
    category_slug: product.category_slug,
    image_url: product.image_url,
    image_path: product.image_path ?? null,
    is_active: product.is_active,
    is_featured: product.is_featured,
    sort_order: String(product.sort_order),
    owner_store_id: String(product.owner_store_id),
    variants: product.variants.map((v) => ({
      label: v.label,
      price: String(v.price),
      sort_order: v.sort_order,
    })),
  };

  const role = isSuperAdmin(admin) ? "admin" : "manager";

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/products"
          className="text-sm text-gray-400 hover:text-[var(--color-primary)] transition-colors"
        >
          ← Back to products
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">Edit: {product.name}</h1>
          {product.publish_state === "live" && (
            <Link
              href={`/product/${product.slug}`}
              target="_blank"
              className="text-sm text-[var(--color-primary)] underline-offset-4 hover:underline"
            >
              View on site ↗
            </Link>
          )}
        </div>
      </div>

      <div className="mb-4">
        <ProductLifecycleActions
          productId={id}
          publishState={product.publish_state}
          rejectionReason={product.rejection_reason}
          role={role}
        />
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-white p-6">
        {role === "admin" ? (
          <ProductForm
            productId={id}
            initialValues={initialValues}
            categories={categories}
            stores={storeRows.map((s) => ({ id: s.id, name: s.name }))}
          />
        ) : (
          <ManagerEditClient
            productId={id}
            initialValues={initialValues}
            publishState={product.publish_state}
          />
        )}
      </div>
    </div>
  );
}
