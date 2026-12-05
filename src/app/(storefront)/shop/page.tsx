import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import PageHeader from "@/shared/ui/PageHeader";
import { getAllProducts, getActiveCategories } from "@/shared/db/queries";
import { dbProductToCatalog } from "@/modules/catalog/catalog";
import { site } from "@/shared/config/site";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbJsonLd } from "@/shared/lib/seo";
import ProductListing from "@/modules/catalog/ui/ProductListing";
import { filtersFromSearchParams } from "@/modules/catalog/shop-filters";

/** Always hit the DB at request time (never bake an empty catalog at build). */
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const raw: Record<string, string | undefined> = {};
  Object.entries(params).forEach(([k, v]) => { if (typeof v === "string") raw[k] = v; });
  const filters = filtersFromSearchParams(raw);

  // Category-specific metadata when only the category filter is set
  if (
    filters.category &&
    !filters.q &&
    filters.sort === "recommended" &&
    filters.minPrice === null &&
    filters.maxPrice === null &&
    !filters.inStock
  ) {
    const storefrontCats = await getActiveCategories().catch(() => []);
    const cat = storefrontCats.find((c) => c.slug === filters.category);
    if (cat) {
      const canonicalUrl = `/shop?category=${cat.slug}`;
      const description = `${cat.description ?? ""} ${site.tagline} — shop ${cat.label.toLowerCase()} at SyloTea.`.trim();
      return {
        title: cat.label,
        description,
        alternates: { canonical: canonicalUrl },
        openGraph: {
          title: `${cat.label} | ${site.name}`,
          description,
          url: canonicalUrl,
          images: cat.image_url ? [{ url: cat.image_url, alt: cat.label }] : [],
        },
      };
    }
  }

  // Default / filtered metadata
  const canonical = filters.category ? `/shop?category=${filters.category}` : "/shop";
  return {
    title: "Shop",
    description: `Browse all ${site.name} products — premium tea, spices, honey, ghee, and more. ${site.tagline}.`,
    alternates: { canonical },
    openGraph: {
      title: `Shop | ${site.name}`,
      description: `Browse all ${site.name} products — premium tea, spices, honey, ghee, and more.`,
      url: canonical,
    },
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const params = await searchParams;
  const raw: Record<string, string | undefined> = {};
  Object.entries(params).forEach(([k, v]) => { if (typeof v === "string") raw[k] = v; });
  const filters = filtersFromSearchParams(raw);

  const [dbProducts, dbCategories] = await Promise.all([
    getAllProducts().catch(() => []),
    getActiveCategories().catch(() => []),
  ]);

  // Empty / inactive categories are not storefront-visible — drop stale filter URLs
  if (filters.category && !dbCategories.some((c) => c.slug === filters.category)) {
    redirect("/shop");
  }

  const products = dbProducts.map(dbProductToCatalog);

  // Resolve category label for header / JSON-LD
  const activeCat = filters.category
    ? dbCategories.find((c) => c.slug === filters.category)
    : null;

  const pageTitle = activeCat ? `${activeCat.emoji} ${activeCat.label}` : "All Products";

  const breadcrumbs = activeCat
    ? [
        { label: "Home", href: "/" },
        { label: "Shop", href: "/shop" },
        { label: activeCat.label },
      ]
    : [
        { label: "Home", href: "/" },
        { label: "Shop" },
      ];

  const jsonLdData = [
    breadcrumbJsonLd(
      activeCat
        ? [
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
            { name: activeCat.label, path: `/shop?category=${activeCat.slug}` },
          ]
        : [
            { name: "Home", path: "/" },
            { name: "Shop", path: "/shop" },
          ],
    ),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: activeCat ? `${activeCat.label} | ${site.name}` : `Shop | ${site.name}`,
      description: activeCat?.description ?? `Browse all products at ${site.name}`,
      url: absoluteUrl(activeCat ? `/shop?category=${activeCat.slug}` : "/shop"),
      isPartOf: { "@id": `${site.url}/#website` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: products
          .filter((p) => !activeCat || p.category === activeCat.slug)
          .map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: product.name,
            url: absoluteUrl(`/product/${product.slug}`),
          })),
      },
    },
  ];

  const navCategories = dbCategories.map((c) => ({
    slug: c.slug,
    label: c.label,
    emoji: c.emoji,
  }));

  return (
    <>
      <JsonLd data={jsonLdData} />
      <PageHeader title={pageTitle} breadcrumbs={breadcrumbs} />

      <section className="py-12 sm:py-16">
        {/* ProductListing reads searchParams client-side from the URL,
            so the static shell can be served while filters apply immediately. */}
        <Suspense>
          <ProductListing products={products} categories={navCategories} />
        </Suspense>
      </section>
    </>
  );
}
