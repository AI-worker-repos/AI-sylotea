import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCategoryById } from "@/shared/db/queries";
import CategoryForm from "../CategoryForm";
import type { CategoryFormValues } from "../CategoryForm";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditCategoryPage({ params }: Props) {
  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (isNaN(id)) notFound();

  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin)) redirect("/admin");

  const cat = await getCategoryById(id).catch(() => null);
  if (!cat) notFound();

  const initialValues: CategoryFormValues = {
    slug: cat.slug,
    label: cat.label,
    emoji: cat.emoji,
    description: cat.description ?? "",
    image_url: cat.image_url,
    image_path: cat.image_path ?? null,
    sort_order: String(cat.sort_order),
    is_active: cat.is_active,
  };

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/categories"
          className="text-sm text-gray-400 hover:text-[var(--color-primary)] transition-colors"
        >
          ← Back to categories
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">
            Edit: {cat.emoji} {cat.label}
          </h1>
          <Link
            href={`/shop?category=${cat.slug}`}
            target="_blank"
            className="text-sm text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            View on site ↗
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-white p-6">
        <CategoryForm categoryId={id} initialValues={initialValues} />
      </div>
    </div>
  );
}
