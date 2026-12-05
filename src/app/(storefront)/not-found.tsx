import type { Metadata } from "next";
import Link from "next/link";
import { getActiveCategories } from "@/shared/db/queries";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "The page you were looking for could not be found.",
};

export default async function NotFound() {
  const categories = await getActiveCategories().catch(() => []);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mx-auto mb-6 text-7xl select-none" aria-hidden="true">
        🍵
      </div>
      <h1 className="text-4xl font-bold text-[var(--color-dark)]">404 — Page not found</h1>
      <p className="mx-auto mt-3 max-w-sm text-gray-600">
        The page you were looking for doesn&apos;t exist or may have been moved.
      </p>

      {/* Popular categories */}
      <div className="mt-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-gray-400">
          Browse our categories
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/shop?category=${cat.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2 text-sm font-semibold text-[var(--color-dark)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            >
              {cat.emoji} {cat.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href="/" className="btn-pill-primary">
          Back to Home
        </Link>
        <Link href="/contact" className="btn-pill-outline">
          Contact Us
        </Link>
      </div>
    </div>
  );
}
