import Link from "next/link";
import { redirect } from "next/navigation";
import CategoryForm from "../CategoryForm";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";

export default async function NewCategoryPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin)) redirect("/admin");

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/admin/categories"
          className="text-sm text-gray-400 hover:text-[var(--color-primary)] transition-colors"
        >
          ← Back to categories
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--color-dark)]">Add Category</h1>
      </div>

      <div className="rounded-2xl border border-[#e8eee4] bg-white p-6">
        <CategoryForm />
      </div>
    </div>
  );
}
