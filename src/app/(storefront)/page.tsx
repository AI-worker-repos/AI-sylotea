import type { Metadata } from "next";
import HeroCarousel from "@/components/home/HeroCarousel";
import TrustStrip from "@/components/home/TrustStrip";
import AboutSection from "@/components/home/AboutSection";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import ArticleSection from "@/components/home/ArticleSection";
import VideoSection from "@/components/home/VideoSection";
import CatalogSection from "@/components/home/CatalogSection";
import TestimonialsSection from "@/components/home/TestimonialsSection";
import ContactStrip from "@/components/home/ContactStrip";
import { site } from "@/shared/config/site";
import { getFeaturedProducts } from "@/shared/db/queries";
import { dbProductToCatalog } from "@/modules/catalog/catalog";

/**
 * Home also needs live DB data (featured products + CatalogSection).
 * Parent (storefront) layout is force-dynamic; keep this explicit so a
 * future layout change cannot re-bake an empty catalog at build time.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: `${site.name} — ${site.tagline}` },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: "/",
    images: [{ url: site.ogImage, alt: `${site.name} — ${site.tagline}` }],
  },
};

export default async function HomePage() {
  const dbFeatured = await getFeaturedProducts().catch(() => []);
  const featuredProducts = dbFeatured.map(dbProductToCatalog);

  return (
    <>
      <HeroCarousel />
      <TrustStrip />
      <AboutSection />
      <FeaturedProducts products={featuredProducts} />
      <ArticleSection />
      <VideoSection />
      <CatalogSection />
      <TestimonialsSection />
      <ContactStrip />
    </>
  );
}
