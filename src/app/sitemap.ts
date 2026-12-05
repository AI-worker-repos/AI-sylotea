import type { MetadataRoute } from "next";
import { getActiveCategories, getAllProductSlugs } from "@/shared/db/queries";
import { site } from "@/shared/config/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  const [categories, productSlugs] = await Promise.all([
    getActiveCategories().catch(() => []),
    getAllProductSlugs().catch(() => [] as string[]),
  ]);

  return [
    { url: site.url, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/about`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    { url: `${site.url}/contact`, lastModified, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/shop`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    ...categories.map((category) => ({
      url: `${site.url}/shop?category=${category.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...productSlugs.map((slug) => ({
      url: `${site.url}/product/${slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
