import { permanentRedirect, notFound } from "next/navigation";
import { getActiveCategories } from "@/shared/db/queries";

/** Statically pre-build one redirect per storefront category (active + has products). */
export async function generateStaticParams() {
  try {
    const cats = await getActiveCategories();
    return cats.map((c) => ({ category: c.slug }));
  } catch {
    return [];
  }
}

interface Props {
  params: Promise<{ category: string }>;
}

/**
 * /shop/[category] is now a thin redirect to /shop?category=…
 * Keeps old bookmarks, Google links, and legacy .html redirect targets
 * pointing at the unified product listing page without a double bounce.
 */
export default async function CategoryRedirectPage({ params }: Props) {
  const { category } = await params;

  // 404 unknown, inactive, or empty (no active products) categories
  const storefrontCats = await getActiveCategories().catch(() => []);
  if (!storefrontCats.some((c) => c.slug === category)) notFound();

  permanentRedirect(`/shop?category=${category}`);
}
