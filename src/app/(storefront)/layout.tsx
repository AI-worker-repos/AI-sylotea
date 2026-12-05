import { Suspense } from "react";
import Header from "@/components/layout/Header";
import AnnouncementBar from "@/components/home/AnnouncementBar";
import Footer from "@/components/layout/Footer";
import BackToTop from "@/components/layout/BackToTop";
import CartDrawer from "@/modules/cart/ui/CartDrawer";
import WhatsAppButton from "@/components/layout/WhatsAppButton";
import { getActiveCategories, getAllProducts } from "@/shared/db/queries";

/**
 * Always render at request time on the server that has MySQL.
 *
 * The cPanel deploy ZIP is built on a machine without DB access
 * (localhost:3306 ECONNREFUSED). If this layout were static/ISR, empty
 * categories would be baked into the HTML and shipped to production —
 * which is why nav / footer / home catalog looked empty after deploy.
 */
export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [dbCats, dbProducts] = await Promise.all([
    getActiveCategories().catch((err) => {
      console.error("[storefront/layout] getActiveCategories failed:", err);
      return [] as Awaited<ReturnType<typeof getActiveCategories>>;
    }),
    getAllProducts().catch((err) => {
      console.error("[storefront/layout] getAllProducts failed:", err);
      return [] as Awaited<ReturnType<typeof getAllProducts>>;
    }),
  ]);
  const navCategories = dbCats.map((c) => ({
    slug: c.slug,
    label: c.label,
    emoji: c.emoji,
    description: c.description ?? "",
    image: c.image_url,
  }));
  const searchProducts = dbProducts.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description ?? "",
    category: p.category_slug,
    image: p.image_url,
    fromPrice: p.variants.length
      ? Math.min(...p.variants.map((v) => v.price))
      : 0,
  }));

  return (
    <>
      <AnnouncementBar />
      <Suspense fallback={null}>
        <Header categories={navCategories} searchProducts={searchProducts} />
      </Suspense>
      <main>{children}</main>
      <Footer categories={navCategories} />
      <CartDrawer />
      <WhatsAppButton />
      <BackToTop />
    </>
  );
}
