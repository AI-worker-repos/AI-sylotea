import Link from "next/link";
import { redirect } from "next/navigation";
import { getAllProductsAdmin, getAllCategoriesAdmin } from "@/shared/db/queries";
import AdminProductsTable from "./AdminProductsTable";
import ChangeRequestsPanel from "@/modules/admin/ui/ChangeRequestsPanel";
import { getCurrentAdmin, isSuperAdmin, isManager } from "@/modules/admin/auth";
import { listStores } from "@/modules/admin/repository";
import {
  getReviewQueueSummary,
  listReviewQueue,
} from "@/modules/catalog/review-queue";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const admin = await getCurrentAdmin();
  const reviewMode = admin ? isSuperAdmin(admin) : false;
  const managerMode = admin ? isManager(admin) : false;
  if (admin && !reviewMode && !managerMode) redirect("/admin");
  let products: Awaited<ReturnType<typeof getAllProductsAdmin>> = [];
  let fetchError = false;
  let categories: { slug: string; label: string }[] = [];
  try {
    const [prods, cats] = await Promise.all([
      getAllProductsAdmin(),
      getAllCategoriesAdmin(),
    ]);
    products = reviewMode
      ? prods
      : prods.filter((p) => admin?.storeId != null && p.owner_store_id === admin.storeId);
    categories = cats.map((c) => ({
      slug: c.slug,
      label: `${c.emoji} ${c.label}${c.is_active ? "" : " (inactive)"}`,
    }));
  } catch {
    fetchError = true;
  }

  const storeNames = reviewMode
    ? new Map((await listStores().catch(() => [])).map((s) => [s.id, s.name]))
    : new Map<number, string>();

  const [queueSummary, queueItems] = reviewMode
    ? await Promise.all([
        getReviewQueueSummary().catch(() => null),
        listReviewQueue(20).catch(() => []),
      ])
    : [null, [] as Awaited<ReturnType<typeof listReviewQueue>>];

  const rows = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    category_slug: p.category_slug,
    image_url: p.image_url,
    is_active: p.is_active,
    is_featured: p.is_featured,
    publish_state: p.publish_state,
    variant_count: p.variants.length,
    from_price: p.variants.length
      ? Math.min(...p.variants.map((v) => v.price))
      : 0,
    store_name: storeNames.get(p.owner_store_id) ?? "",
  }));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">Products</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {products.length} product{products.length !== 1 ? "s" : ""} in catalog
          </p>
        </div>
        {(reviewMode || managerMode) && (
          <Link href="/admin/products/new" className="btn-pill-primary">
            + Add Product
          </Link>
        )}
      </div>

      {fetchError && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          Could not load products. Check the database connection.
        </div>
      )}

      {reviewMode && queueSummary && queueSummary.totalPending > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="font-bold text-amber-950">Review queue</p>
          <p className="mt-1 text-sm text-amber-900/80">
            {queueSummary.totalPending} waiting
            {queueSummary.oldestAgeHuman
              ? ` · oldest ${queueSummary.oldestAgeHuman}`
              : ""}
            {" · "}
            {queueSummary.hiddenByEdit} hidden by pending edits
          </p>
          {queueItems.length > 0 && (
            <ul className="mt-3 space-y-1.5 text-sm">
              {queueItems.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-2">
                  <Link
                    href={`/admin/products/${item.id}`}
                    className="font-semibold text-amber-950 hover:underline"
                  >
                    {item.name}
                  </Link>
                  <span className="text-amber-800/80">
                    {item.publishState.replace(/_/g, " ")} · waiting{" "}
                    {item.waitingHuman}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {reviewMode && (
        <div className="mb-6">
          <ChangeRequestsPanel entity="product" mode="review" />
        </div>
      )}

      {products.length === 0 && !fetchError && (
        <div className="rounded-2xl border border-[#e8eee4] bg-white px-6 py-12 text-center">
          <p className="text-gray-500">No products yet.</p>
          {reviewMode && (
            <Link
              href="/admin/products/new"
              className="mt-3 inline-block text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
            >
              Add your first product →
            </Link>
          )}
        </div>
      )}

      {products.length > 0 && (
        <AdminProductsTable
          products={rows}
          categories={categories}
          readOnly={false}
        />
      )}
    </div>
  );
}
