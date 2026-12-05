/**
 * DEPRECATED runtime usage — categories now live in the `categories` database table.
 * Use catalog repository helpers in server components.
 *
 * Kept as TS fallback / reference matching `002_catalog_seed.sql` (v1 dump, minus mouse-g).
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

/** Seed data — matches categories in `002_catalog_seed.sql`. */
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
  {
    slug: "lentils-pulses",
    label: "Lentils & Pulses",
    emoji: "🫛",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/91e5c2f650647ca5363e98a320398aa7.webp",
    description:
      "Everyday dals for the Bangladeshi kitchen — masoor, moong, cholar, and mashkolai, cleaned and packed for the week’s cooking.",
  },
  {
    slug: "flour-grains",
    label: "Flour & Grains",
    emoji: "🌾",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/b83219e76f682c656240a4521ccc1d6b.webp",
    description:
      "Milled grains for the daily kitchen: atta for ruti, suji for halwa and semai, besan for batter, and rice flour for pithas.",
  },
  {
    slug: "pickles",
    label: "Pickles",
    emoji: "🥒",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/4f4cf076d90537eff4f37e0931627eec.webp",
    description:
      "Small-batch achars in mustard oil, with the sharp, savoury taste of a Sylheti kitchen. A spoonful beside rice, dal, or khichuri.",
  },
];

export const categoryBySlug = Object.fromEntries(
  categories.map((c) => [c.slug, c]),
) as Record<string, Category>;
