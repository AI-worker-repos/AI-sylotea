import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import AddToCartForm from "@/modules/catalog/ui/AddToCartForm";
import StickyAddToCart from "@/modules/catalog/ui/StickyAddToCart";
import {
  getAllProductSlugs,
  getProductBySlug,
  getProductsByCategory,
  getCategoryBySlug,
} from "@/shared/db/queries";
import { dbProductToCatalog } from "@/modules/catalog/catalog";
import { formatPrice } from "@/shared/lib/money";
import { site } from "@/shared/config/site";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, breadcrumbJsonLd } from "@/shared/lib/seo";
import { variantInStock } from "@/modules/stock/stock";

/** Refresh product data every 60 seconds (ISR). Stock is included in this data. */
export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const slugs = await getAllProductSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const dbProduct = await getProductBySlug(slug).catch(() => null);
  if (!dbProduct) return {};
  const product = dbProductToCatalog(dbProduct);
  const url = `/product/${product.slug}`;
  return {
    title: product.name,
    description: `${product.description} ${site.tagline} — shop ${product.name} at SyloTea.`,
    alternates: { canonical: url },
    openGraph: {
      title: `${product.name} | ${site.name}`,
      description: product.description,
      url,
      images: [{ url: product.image, alt: product.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | ${site.name}`,
      description: product.description,
      images: [product.image],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const dbProduct = await getProductBySlug(slug).catch(() => null);
  if (!dbProduct) notFound();

  const product = dbProductToCatalog(dbProduct);

  // Fetch category from DB
  const cat = await getCategoryBySlug(product.category).catch(() => null);
  if (!cat) notFound();

  const dbRelated = await getProductsByCategory(product.category).catch(() => []);
  const related = dbRelated
    .filter((p) => p.slug !== product.slug)
    .slice(0, 3)
    .map(dbProductToCatalog);

  const lowest = product.variants[0].price;
  const highest = product.variants[product.variants.length - 1].price;

  // Any variant available = product is in stock for schema
  const anyInStock = product.variants.some(variantInStock);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: absoluteUrl(product.image),
    sku: String(product.id),
    brand: { "@type": "Brand", name: site.name },
    category: cat.label,
    url: absoluteUrl(`/product/${product.slug}`),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "BDT",
      lowPrice: lowest,
      highPrice: highest,
      offerCount: product.variants.length,
      availability: anyInStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url: absoluteUrl(`/product/${product.slug}`),
    },
  };

  return (
    <>
      <JsonLd
        data={[
          productJsonLd,
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: cat.label, path: `/shop?category=${cat.slug}` },
            { name: product.name, path: `/product/${product.slug}` },
          ]),
        ]}
      />
      <nav aria-label="Breadcrumb" className="border-b border-[#e8eee4] bg-[var(--color-light)]">
        <ol className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3 text-sm sm:px-6">
          <li>
            <Link href="/" className="text-gray-600 transition-colors hover:text-[var(--color-primary)]">
              Home
            </Link>
          </li>
          <li aria-hidden="true" className="text-gray-400">/</li>
          <li>
            <Link
              href={`/shop?category=${cat.slug}`}
              className="text-gray-600 transition-colors hover:text-[var(--color-primary)]"
            >
              {cat.label}
            </Link>
          </li>
          <li aria-hidden="true" className="text-gray-400">/</li>
          <li className="min-w-0 font-semibold text-[var(--color-dark)]">
            <span className="block truncate sm:whitespace-normal">{product.name}</span>
          </li>
        </ol>
      </nav>

      <section className="py-6 sm:py-10 lg:py-14">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
          <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
            <div className="lg:sticky lg:top-24">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--color-light)] ring-1 ring-black/5">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="(max-width: 1024px) 100vw, 640px"
                />
              </div>
            </div>

            <div className="min-w-0">
              <Link
                href={`/shop?category=${cat.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-light)] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)] hover:text-white"
              >
                <span aria-hidden="true">{cat.emoji}</span>
                {cat.label}
              </Link>

              <h1 className="mt-3 text-[clamp(1.75rem,4vw,2.75rem)] font-bold leading-tight text-[var(--color-dark)]">
                {product.name}
              </h1>

              <p className="mt-2 text-sm text-gray-500">
                {formatPrice(lowest)} – {formatPrice(highest)}
                <span className="mx-2 text-gray-300">·</span>
                {product.variants.map((v) => v.label).join(" · ")}
              </p>

              {/* Stock status line */}
              <p className={`mt-2 inline-flex items-center gap-1.5 text-sm font-semibold ${anyInStock ? "text-green-700" : "text-red-600"}`}>
                <span
                  className={`h-2 w-2 rounded-full ${anyInStock ? "bg-green-500" : "bg-red-400"}`}
                  aria-hidden="true"
                />
                {anyInStock ? "In stock" : "Out of stock"}
              </p>

              <p className="mt-4 max-w-prose text-[0.975rem] leading-7 text-gray-600 sm:text-base">
                {product.description}
              </p>

              {/* Stock data is now in product.variants — no separate client fetch needed */}
              <div className="mt-6 rounded-2xl border border-[#e8eee4] bg-white p-4 shadow-sm sm:p-6">
                <AddToCartForm product={product} />
              </div>

              <ul className="mt-4 grid grid-cols-1 gap-2 min-[480px]:grid-cols-3">
                <Assurance title="Pack sizes" detail={product.variants.map((v) => v.label).join(", ")} />
                <Assurance title="Origin" detail="Sylhet, Bangladesh" />
                <Assurance title="Payment" detail="Cash on Delivery" />
              </ul>

              {/* Delivery + COD info */}
              <div className="mt-4 space-y-2.5 rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] p-4 text-sm">
                <div className="flex items-start gap-2.5">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                  </svg>
                  <div>
                    <p className="font-semibold text-[var(--color-dark)]">Delivery across Bangladesh</p>
                    <p className="text-gray-500">Sylhet city from ৳60 · Dhaka from ৳120 · Free delivery over ৳3,000</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <svg className="mt-0.5 h-4 w-4 shrink-0 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <div>
                    <p className="font-semibold text-green-700">Cash on Delivery (COD)</p>
                    <p className="text-gray-500">Pay in cash when your order arrives — no advance payment needed.</p>
                  </div>
                </div>
                <a
                  href={`https://wa.me/${site.contact.phone[0].replace(/[\s\-+]/g, "")}?text=${encodeURIComponent(`Hi, I'd like to order: ${product.name}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  Order via WhatsApp
                </a>
              </div>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-14 border-t border-[#e8eee4] pt-10 sm:mt-16 sm:pt-12">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--color-primary)]">
                    You may also like
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[var(--color-dark)] sm:text-3xl">
                    More {cat.label.toLowerCase()}
                  </h2>
                </div>
                <Link
                  href={`/shop?category=${cat.slug}`}
                  className="text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
                >
                  View all {cat.label}
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {related.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    className="group overflow-hidden rounded-2xl border border-[#e8eee4] bg-white transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[var(--color-light)]">
                      <Image
                        src={p.image}
                        alt={p.name}
                        fill
                        className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                        sizes="(max-width: 480px) 100vw, (max-width: 1024px) 50vw, 400px"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-[var(--color-dark)] group-hover:text-[var(--color-primary)]">
                        {p.name}
                      </h3>
                      <p className="mt-1 text-sm font-semibold text-[var(--color-primary)]">
                        From {formatPrice(p.variants[0].price)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Sticky mobile add-to-cart bar */}
      <StickyAddToCart product={product} />
    </>
  );
}

function Assurance({ title, detail }: { title: string; detail: string }) {
  return (
    <li className="rounded-xl bg-[var(--color-light)] px-3 py-3">
      <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-gray-500">{title}</p>
      <p className="mt-1 text-sm font-semibold leading-snug text-[var(--color-dark)]">{detail}</p>
    </li>
  );
}
