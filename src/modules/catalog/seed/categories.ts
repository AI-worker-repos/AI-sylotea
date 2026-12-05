/**
 * DEPRECATED runtime usage — categories now live in the `categories` database table.
 * Use `getActiveCategories()` from `src/lib/db/queries.ts` in server components.
 *
 * This file is kept only so legacy imports (including `src/data/products.ts`) continue
 * to compile.  The `categories` array and `categoryBySlug` map are no longer imported
 * by any storefront or admin page; they are used only as a reference for the phpMyAdmin
 * seed in migration 0004_categories_and_stock_phpmyadmin.sql.
 */

/** Any valid category slug.  Was a union type; now an alias for `string` so DB-driven
 *  slugs are accepted without a code change each time a category is added. */
export type CategorySlug = string;

export interface Category {
  slug: CategorySlug;
  label: string;
  emoji: string;
  image: string;
  description: string;
}

/** Seed data — matches the INSERT in migration 0004. */
export const categories: Category[] = [
  {
    slug: "tea",
    label: "Tea",
    emoji: "🍵",
    image: "https://img.sylotea.com/uploads/main/2026/11/ae750520e688893733f44e2e2a843c31.webp",
    description: "Premium Sylheti teas — handpicked, aromatic, and full of tradition.",
  },
  {
    slug: "spices",
    label: "Spices",
    emoji: "🌿",
    image: "https://img.sylotea.com/uploads/main/2026/11/99db2038a267d94026e0549b91cc3e23.webp",
    description: "Whole and ground spices sourced from the finest growing regions.",
  },
  {
    slug: "nuts-and-others",
    label: "Nuts & Seeds",
    emoji: "🥜",
    image: "https://img.sylotea.com/uploads/main/2026/11/414923a9716dd4c2db750160744be822.webp",
    description: "Nutritious nuts and seeds for healthy snacking and cooking.",
  },
  {
    slug: "oil",
    label: "Oil",
    emoji: "🫒",
    image: "https://img.sylotea.com/uploads/main/2026/11/2ddb526270e757e65395946e87c030ed.webp",
    description: "Cold-pressed and refined oils for a healthy kitchen.",
  },
  {
    slug: "honey",
    label: "Honey",
    emoji: "🍯",
    image: "https://img.sylotea.com/uploads/main/2026/11/321e040d64c75ddc0e2001afa70e28f3.webp",
    description: "Pure, raw honey from natural flower sources across Bangladesh.",
  },
  {
    slug: "sugar-and-jaggery",
    label: "Sugar & Jaggery",
    emoji: "🧂",
    image: "https://img.sylotea.com/uploads/main/2026/11/ad3ea28e81c70d80d05ec9c867b3e279.webp",
    description: "Natural sweeteners: unrefined jaggery and wholesome sugar.",
  },
  {
    slug: "ghee",
    label: "Ghee",
    emoji: "🧈",
    image: "https://img.sylotea.com/uploads/main/2026/11/124c052fa03a56edeb29347175fe12d0.webp",
    description: "Clarified butter crafted the traditional way for rich flavour.",
  },
  {
    slug: "dates",
    label: "Dates",
    emoji: "🌴",
    image: "https://img.sylotea.com/uploads/main/2026/11/47865ea57f05528d91d19f5ea45a1ace.webp",
    description: "Premium dates — Ajwa, Medjool, and more — sourced from the Middle East.",
  },
  {
    slug: "rice",
    label: "Rice",
    emoji: "🍚",
    image: "https://img.sylotea.com/uploads/main/2026/11/9dd4140e6acc01b242a5fed9a430351b.webp",
    description: "Fragrant Bangladeshi rice varieties: Basmati, Chinigura, and Katari Atop.",
  },
];

export const categoryBySlug = Object.fromEntries(
  categories.map((c) => [c.slug, c]),
) as Record<string, Category>;
