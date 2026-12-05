import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getAllCategoriesAdmin } from "@/shared/db/queries";
import ChangeRequestsPanel from "@/modules/admin/ui/ChangeRequestsPanel";
import { getCurrentAdmin, isSuperAdmin } from "@/modules/admin/auth";

export const metadata: Metadata = { title: "Categories" };
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const admin = await getCurrentAdmin();
  if (!admin || !isSuperAdmin(admin)) redirect("/admin");
  const reviewMode = true;
  const cats = await getAllCategoriesAdmin();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-dark)]">Categories</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage product categories. Changes appear on the storefront within 60 seconds.
          </p>
        </div>
        <Link
          href="/admin/categories/new"
          className="btn-pill-primary py-2.5 px-5 text-sm"
        >
          + Add category
        </Link>
      </div>

      {reviewMode && (
        <ChangeRequestsPanel entity="category" mode="review" />
      )}

      {cats.length === 0 ? (
        <div className="rounded-2xl border border-[#e8eee4] bg-white px-6 py-12 text-center">
          <p className="text-sm text-gray-500">No categories yet.</p>
          <Link
            href="/admin/categories/new"
            className="mt-3 inline-block text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            Add the first category
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="border-b border-[#e8eee4] text-xs font-semibold uppercase tracking-wider text-gray-400">
                <th className="px-5 py-3 text-left">Image</th>
                <th className="px-5 py-3 text-left">Category</th>
                <th className="hidden px-5 py-3 text-left sm:table-cell">Slug</th>
                <th className="hidden px-5 py-3 text-center md:table-cell">Order</th>
                <th className="px-5 py-3 text-center">Active</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8eee4]">
              {cats.map((cat) => (
                <tr key={cat.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3">
                    <div className="relative h-12 w-20 overflow-hidden rounded-lg bg-[var(--color-light)]">
                      {cat.image_url ? (
                        <Image
                          src={cat.image_url}
                          alt={cat.label}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-lg">
                          {cat.emoji}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className="font-semibold text-[var(--color-dark)]">
                      {cat.emoji} {cat.label}
                    </span>
                    {cat.description && (
                      <p className="mt-0.5 max-w-xs truncate text-xs text-gray-400">
                        {cat.description}
                      </p>
                    )}
                  </td>
                  <td className="hidden px-5 py-3 font-mono text-xs text-gray-500 sm:table-cell">
                    {cat.slug}
                  </td>
                  <td className="hidden px-5 py-3 text-center text-gray-500 md:table-cell">
                    {cat.sort_order}
                  </td>
                  <td className="px-5 py-3 text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                        cat.is_active
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {cat.is_active ? "Active" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <Link
                      href={`/admin/categories/${cat.id}`}
                      className="text-xs font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
