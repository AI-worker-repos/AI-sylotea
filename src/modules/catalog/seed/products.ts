import type { CategorySlug } from "./categories";

export interface Variant {
  label: string;
  price: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: CategorySlug;
  image: string;
  variants: Variant[];
}

const products: Product[] = [
  // ── Tea ─────────────────────────────────────────────────────────
  {
    id: 1,
    slug: "black-tea",
    name: "Black Tea",
    description:
      "Black tea is a type of tea that is more oxidized than oolong, yellow, white, and green teas. Black tea is generally stronger in flavour than other teas.",
    category: "tea",
    image: "https://img.sylotea.com/uploads/main/2026/11/807513056b94bf3fee050c06ca40cd5b.webp",
    variants: [
      { label: "250g", price: 200 },
      { label: "500g", price: 400 },
      { label: "1kg", price: 800 },
    ],
  },
  {
    id: 2,
    slug: "green-tea",
    name: "Green Tea",
    description:
      "Green tea comes from unoxidized leaves of the Camellia sinensis bush. It is one of the least processed types of tea and therefore contains the most antioxidants.",
    category: "tea",
    image: "https://img.sylotea.com/uploads/main/2026/11/e4fbe6d17a36462cbb9f5b466ee0dd63.webp",
    variants: [
      { label: "250g", price: 875 },
      { label: "500g", price: 1750 },
      { label: "1kg", price: 3500 },
    ],
  },
  {
    id: 3,
    slug: "masala-tea",
    name: "Masala Tea",
    description:
      "Masala chai is a popular beverage originating from South Asia. It is made by brewing black tea with a mixture of aromatic herbs and spices.",
    category: "tea",
    image: "https://img.sylotea.com/uploads/main/2026/11/d413d16fcb98a11a5e9492adb7a8e4fd.webp",
    variants: [
      { label: "250g", price: 250 },
      { label: "500g", price: 500 },
      { label: "1kg", price: 1000 },
    ],
  },
  // ── Spices ──────────────────────────────────────────────────────
  {
    id: 4,
    slug: "cloves",
    name: "Cloves",
    description:
      "Cloves are the aromatic flower buds of a tree in the family Myrtaceae, Syzygium aromaticum. They are native to the Maluku Islands.",
    category: "spices",
    image: "https://img.sylotea.com/uploads/main/2026/11/9ce9219c22232a43fca2360c4814289d.webp",
    variants: [
      { label: "100g", price: 175 },
      { label: "250g", price: 438 },
      { label: "1kg", price: 1750 },
    ],
  },
  {
    id: 5,
    slug: "cardamom",
    name: "Cardamom",
    description:
      "Cardamom is a spice that comes from the seeds of plants in the Zingiberaceae family. It has a warm, sweet, and spicy aroma.",
    category: "spices",
    image: "https://img.sylotea.com/uploads/main/2026/11/3616939b116d24f679a0fae518ed50df.webp",
    variants: [
      { label: "100g", price: 380 },
      { label: "250g", price: 950 },
      { label: "1kg", price: 3800 },
    ],
  },
  {
    id: 6,
    slug: "nutmeg",
    name: "Nutmeg",
    description:
      "Nutmeg is a spice that comes from the seed of the Myristica fragrans tree. It has a warm, slightly sweet flavour.",
    category: "spices",
    image: "https://img.sylotea.com/uploads/main/2026/11/8a456b1d2ae4b1acab0706cf1baac1a7.webp",
    variants: [
      { label: "100g", price: 95 },
      { label: "250g", price: 238 },
      { label: "1kg", price: 950 },
    ],
  },
  {
    id: 7,
    slug: "star-masala",
    name: "Star Masala",
    description:
      "Star anise is a spice made from the fruit of the Chinese evergreen tree Illicium verum. Its strong, licorice-like flavour elevates curries and teas.",
    category: "spices",
    image: "https://img.sylotea.com/uploads/main/2026/11/5f803f8162aea3b6ac18e4cff3fc183d.webp",
    variants: [
      { label: "100g", price: 158 },
      { label: "250g", price: 395 },
      { label: "1kg", price: 1580 },
    ],
  },
  {
    id: 8,
    slug: "mix-masala",
    name: "Mix Masala",
    description:
      "A perfect blend of 10 choicest, aromatic and roasted spices. The secret ingredient that makes your everyday vegetables and curries extraordinary.",
    category: "spices",
    image: "https://img.sylotea.com/uploads/main/2026/11/229cdbf13d4ad787de2a7b9755f3aac8.webp",
    variants: [
      { label: "250g", price: 125 },
      { label: "500g", price: 250 },
      { label: "1kg", price: 500 },
    ],
  },
  {
    id: 9,
    slug: "cinnamon",
    name: "Cinnamon",
    description:
      "Cinnamon is a spice that comes from the bark of certain trees in the Cinnamomum genus. It has a sweet, warm flavour and is used in both sweet and savoury dishes.",
    category: "spices",
    image: "https://img.sylotea.com/uploads/main/2026/11/1417a69df8db6b2e68dfa8512bfc451a.webp",
    variants: [
      { label: "100g", price: 58 },
      { label: "250g", price: 145 },
      { label: "1kg", price: 579 },
    ],
  },
  // ── Nuts & Seeds ────────────────────────────────────────────────
  {
    id: 10,
    slug: "almond",
    name: "Almond",
    description:
      "Premium almonds rich in healthy fats, protein, fibre, vitamins, and minerals. A nutritious and satisfying snack.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/306870e83eb55447cfae4d2939359885.webp",
    variants: [
      { label: "250g", price: 363 },
      { label: "500g", price: 725 },
      { label: "1kg", price: 1450 },
    ],
  },
  {
    id: 11,
    slug: "chia-seeds",
    name: "Chia Seeds",
    description:
      "Chia seeds are tiny black seeds from the plant Salvia hispanica. They are among the most nutritious foods on the planet, loaded with fibre and omega-3 fatty acids.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/6ffcdc208afc60536140492b979e3690.webp",
    variants: [
      { label: "250g", price: 113 },
      { label: "500g", price: 225 },
      { label: "1kg", price: 450 },
    ],
  },
  {
    id: 12,
    slug: "cashew-nut",
    name: "Cashew Nut",
    description:
      "Cashews are a rich source of protein and healthy fats. Their creamy, mild flavour makes them perfect for snacking and cooking.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/1450e853bb37d4ea64dbcd7bc37fb66e.webp",
    variants: [
      { label: "250g", price: 300 },
      { label: "500g", price: 600 },
      { label: "1kg", price: 1200 },
    ],
  },
  {
    id: 13,
    slug: "roasted-cashew-nuts",
    name: "Roasted Cashew Nuts",
    description:
      "Premium cashew nuts, dry-roasted to perfection for a satisfying crunch and rich, nutty flavour.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/762e222985f55790917fe82d38242cfe.webp",
    variants: [
      { label: "250g", price: 498 },
      { label: "500g", price: 995 },
      { label: "1kg", price: 1990 },
    ],
  },
  {
    id: 14,
    slug: "roasted-chinese-almonds",
    name: "Roasted Chinese Almonds",
    description:
      "Ginkgo nuts roasted to bring out their savoury, slightly sweet flavour. A popular snack and cooking ingredient.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/81e23b2117df493a3923f829516727df.webp",
    variants: [
      { label: "250g", price: 150 },
      { label: "500g", price: 300 },
      { label: "1kg", price: 599 },
    ],
  },
  {
    id: 15,
    slug: "raw-chinese-almonds",
    name: "Raw Chinese Almonds",
    description:
      "Raw ginkgo nuts, a nutritious ingredient used in traditional Asian cooking and herbal remedies.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/280f60548f4a33941cd29fe649201712.webp",
    variants: [
      { label: "250g", price: 62 },
      { label: "500g", price: 124 },
      { label: "1kg", price: 248 },
    ],
  },
  {
    id: 16,
    slug: "pistachio-nuts",
    name: "Pistachio Nuts",
    description:
      "Premium pistachio nuts, a rich source of healthy fats, protein, and antioxidants. Naturally delicious and satisfying.",
    category: "nuts-and-others",
    image: "https://img.sylotea.com/uploads/main/2026/11/1ff28dd68b475782dbe6184102f534f8.webp",
    variants: [
      { label: "250g", price: 725 },
      { label: "500g", price: 1450 },
      { label: "1kg", price: 2899 },
    ],
  },
  // ── Oil ─────────────────────────────────────────────────────────
  {
    id: 17,
    slug: "black-cumin-oil",
    name: "Black Cumin Oil",
    description:
      "Cold-pressed black cumin (kalonji) oil, revered for centuries in traditional medicine for its powerful health benefits.",
    category: "oil",
    image: "https://img.sylotea.com/uploads/main/2026/11/556d48e5e755a55ea1ceb6ca208ea7c0.webp",
    variants: [
      { label: "250ml", price: 225 },
      { label: "500ml", price: 450 },
      { label: "1L", price: 900 },
    ],
  },
  {
    id: 18,
    slug: "coconut-oil",
    name: "Coconut Oil",
    description:
      "Pure coconut oil, versatile for cooking, baking, and skin care. Naturally rich in healthy medium-chain fatty acids.",
    category: "oil",
    image: "https://img.sylotea.com/uploads/main/2026/11/8dda199df48bb9af8a6d31812b829a3d.webp",
    variants: [
      { label: "250ml", price: 200 },
      { label: "500ml", price: 400 },
      { label: "1L", price: 800 },
    ],
  },
  {
    id: 19,
    slug: "olive-oil",
    name: "Olive Oil",
    description:
      "High-quality olive oil with a light, fruity flavour. A staple of healthy Mediterranean-style cooking.",
    category: "oil",
    image: "https://img.sylotea.com/uploads/main/2026/11/c98cc37b715c6d1d5f93d2a8fe998e71.webp",
    variants: [
      { label: "250ml", price: 63 },
      { label: "500ml", price: 125 },
      { label: "1L", price: 250 },
    ],
  },
  {
    id: 20,
    slug: "linseed-oil",
    name: "Linseed Oil",
    description:
      "Cold-pressed flaxseed (linseed) oil, one of the richest plant sources of omega-3 fatty acids.",
    category: "oil",
    image: "https://img.sylotea.com/uploads/main/2026/11/22c60a55cb2f8de928509aa8180d5427.webp",
    variants: [
      { label: "250ml", price: 433 },
      { label: "500ml", price: 867 },
      { label: "1L", price: 1733 },
    ],
  },
  {
    id: 21,
    slug: "ghani-broken-mustard-oil",
    name: "Ghani Broken Mustard Oil",
    description:
      "Traditional wooden-press (ghani) mustard oil with a pungent, distinctive flavour used across South Asian cuisine.",
    category: "oil",
    image: "https://img.sylotea.com/uploads/main/2026/11/eb5bbf7f2f8e39fa1452a0f22a26250d.webp",
    variants: [
      { label: "250ml", price: 75 },
      { label: "500ml", price: 150 },
      { label: "1L", price: 300 },
    ],
  },
  {
    id: 22,
    slug: "sesame-oil",
    name: "Sesame Oil",
    description:
      "Rich, nutty sesame oil — a staple in Asian cooking that adds a deep, toasty flavour to dishes.",
    category: "oil",
    image: "https://img.sylotea.com/uploads/main/2026/11/1a878167d3ecca2bf1f61d44944bf858.webp",
    variants: [
      { label: "250ml", price: 25 },
      { label: "500ml", price: 50 },
      { label: "1L", price: 100 },
    ],
  },
  // ── Honey ───────────────────────────────────────────────────────
  {
    id: 23,
    slug: "natural-chak-honey",
    name: "Natural Chak Honey",
    description:
      "Pure, raw honey harvested from the natural forest combs of the Sundarban mangroves. Rich in flavour and natural goodness.",
    category: "honey",
    image: "https://img.sylotea.com/uploads/main/2026/11/6b271277bf5f49f5cd0b1965980d7079.webp",
    variants: [
      { label: "250g", price: 400 },
      { label: "500g", price: 799 },
      { label: "1kg", price: 1598 },
    ],
  },
  {
    id: 24,
    slug: "mustard-flower-honey",
    name: "Mustard Flower Honey",
    description:
      "Light, golden honey collected by bees from mustard blossoms. Mildly sweet with a slightly tangy note.",
    category: "honey",
    image: "https://img.sylotea.com/uploads/main/2026/11/323d9fc46660837ce3c392276c048771.webp",
    variants: [
      { label: "250g", price: 125 },
      { label: "500g", price: 250 },
      { label: "1kg", price: 500 },
    ],
  },
  {
    id: 25,
    slug: "lychee-flower-honey",
    name: "Lychee Flower Honey",
    description:
      "Delicate, fragrant honey produced from lychee blossoms. Its floral sweetness makes it perfect for tea and desserts.",
    category: "honey",
    image: "https://img.sylotea.com/uploads/main/2026/11/c53cf27d13a87ee1b82e7c6fb8a78108.webp",
    variants: [
      { label: "250g", price: 188 },
      { label: "500g", price: 375 },
      { label: "1kg", price: 750 },
    ],
  },
  {
    id: 26,
    slug: "black-cumin-flower-honey",
    name: "Black Cumin Flower Honey",
    description:
      "A rare and prized honey from black cumin (kalonji) flowers, combining the therapeutic benefits of both honey and black seed.",
    category: "honey",
    image: "https://img.sylotea.com/uploads/main/2026/11/91bd114a67448c72ae43ca5ee4724a13.webp",
    variants: [
      { label: "250g", price: 274 },
      { label: "500g", price: 547 },
      { label: "1kg", price: 1094 },
    ],
  },
  // ── Sugar & Jaggery ─────────────────────────────────────────────
  {
    id: 27,
    slug: "red-sugar",
    name: "Red Sugar",
    description:
      "Minimally processed red cane sugar with a rich molasses flavour. A healthier alternative to refined white sugar.",
    category: "sugar-and-jaggery",
    image: "https://img.sylotea.com/uploads/main/2026/11/3eb451b252b6ac93361d88d51f212bfd.webp",
    variants: [
      { label: "250g", price: 55 },
      { label: "500g", price: 110 },
      { label: "1kg", price: 220 },
    ],
  },
  {
    id: 28,
    slug: "date-molasses",
    name: "Date Molasses",
    description:
      "Thick, dark date molasses (date syrup) — a traditional sweetener with a deep, caramel-like flavour used in desserts and cooking.",
    category: "sugar-and-jaggery",
    image: "https://img.sylotea.com/uploads/main/2026/11/3f13ad563cfa4fc8394c83ce8d24714e.webp",
    variants: [
      { label: "250g", price: 168 },
      { label: "500g", price: 335 },
      { label: "1kg", price: 670 },
    ],
  },
  // ── Ghee ────────────────────────────────────────────────────────
  {
    id: 29,
    slug: "gawa-ghee",
    name: "Gawa Ghee",
    description:
      "Traditional clarified butter slow-cooked from cow milk, bringing the authentic rich flavour of the countryside to your kitchen.",
    category: "ghee",
    image: "https://img.sylotea.com/uploads/main/2026/11/f968f0cf274661647e450e224c6eb739.webp",
    variants: [
      { label: "250g", price: 363 },
      { label: "500g", price: 725 },
      { label: "1kg", price: 1450 },
    ],
  },
  {
    id: 30,
    slug: "cream-ghee",
    name: "Cream Ghee",
    description:
      "Smooth, aromatic ghee made from pure dairy cream — perfectly clarified for a golden, nutty finish.",
    category: "ghee",
    image: "https://img.sylotea.com/uploads/main/2026/11/d0e4d23c45129dde13b46c46594c9839.webp",
    variants: [
      { label: "250g", price: 325 },
      { label: "500g", price: 650 },
      { label: "1kg", price: 1300 },
    ],
  },
  {
    id: 31,
    slug: "butter",
    name: "Butter",
    description:
      "Pure, creamy butter made from fresh milk. Ideal for spreading, baking, and adding richness to savoury dishes.",
    category: "ghee",
    image: "https://img.sylotea.com/uploads/main/2026/11/afd2d14f37321f5842068927baa70d15.webp",
    variants: [
      { label: "250g", price: 370 },
      { label: "500g", price: 740 },
      { label: "1kg", price: 1480 },
    ],
  },
  // ── Dates ───────────────────────────────────────────────────────
  {
    id: 32,
    slug: "ajwa-date",
    name: "Ajwa Date",
    description:
      "Ajwa dates are a soft dry variety of date fruit from Saudi Arabia. Cherished for their deep, dark colour and exceptional sweetness.",
    category: "dates",
    image: "https://img.sylotea.com/uploads/main/2026/11/1fe57346971f1849812500c96aa368e9.webp",
    variants: [
      { label: "250g", price: 350 },
      { label: "500g", price: 700 },
      { label: "1kg", price: 1400 },
    ],
  },
  {
    id: 33,
    slug: "maryam-date",
    name: "Maryam Date",
    description:
      "Maryam dates are known for their medium size, golden-brown skin, and semi-dry texture with a mellow sweetness.",
    category: "dates",
    image: "https://img.sylotea.com/uploads/main/2026/11/8382722bc8dbc2f361a283545ec4d2be.webp",
    variants: [
      { label: "250g", price: 200 },
      { label: "500g", price: 400 },
      { label: "1kg", price: 800 },
    ],
  },
  {
    id: 34,
    slug: "mabrum-date",
    name: "Mabrum Date",
    description:
      "Mabrum dates originate from Saudi Arabia and are recognized by their long, thin shape and caramel-like flavour.",
    category: "dates",
    image: "https://img.sylotea.com/uploads/main/2026/11/683ab19028200df0214bcbe26d5cb7bb.webp",
    variants: [
      { label: "250g", price: 195 },
      { label: "500g", price: 390 },
      { label: "1kg", price: 780 },
    ],
  },
  {
    id: 35,
    slug: "kurma-date",
    name: "Kurma Date",
    description:
      "Classic Kurma dates with a soft, chewy texture and natural sweetness. A popular everyday variety enjoyed across Asia.",
    category: "dates",
    image: "https://img.sylotea.com/uploads/main/2026/11/b04719f2e7118d834b3972f65b440947.webp",
    variants: [
      { label: "250g", price: 115 },
      { label: "500g", price: 230 },
      { label: "1kg", price: 460 },
    ],
  },
  {
    id: 36,
    slug: "date-palm",
    name: "Date Palm",
    description:
      "Locally sourced date palm fruit, small and firm with a distinct earthy sweetness cherished in Bangladeshi culture.",
    category: "dates",
    image: "https://img.sylotea.com/uploads/main/2026/11/75b1b76d6400d4542ca4d652a7f6c728.webp",
    variants: [
      { label: "250g", price: 75 },
      { label: "500g", price: 150 },
      { label: "1kg", price: 300 },
    ],
  },
  {
    id: 37,
    slug: "medjool-dates",
    name: "Medjool Dates",
    description:
      "The King of Dates — large, plump, and luxuriously sweet. Medjool dates are prized worldwide for their soft, moist flesh.",
    category: "dates",
    image: "https://img.sylotea.com/uploads/main/2026/11/c5c9db103e537c0f08a92c73d0965db8.webp",
    variants: [
      { label: "250g", price: 250 },
      { label: "500g", price: 500 },
      { label: "1kg", price: 1000 },
    ],
  },
  // ── Rice ────────────────────────────────────────────────────────
  {
    id: 38,
    slug: "basmati-rice",
    name: "Basmati Rice (Long Grain)",
    description:
      "Extra-long grain Basmati rice with a delicate floral aroma. Each grain cooks to perfection — fluffy, separate, and fragrant.",
    category: "rice",
    image: "https://img.sylotea.com/uploads/main/2026/11/e92363313cadf9dc9cecadd3270876c9.webp",
    variants: [
      { label: "1kg", price: 400 },
      { label: "2kg", price: 800 },
      { label: "5kg", price: 2000 },
    ],
  },
  {
    id: 39,
    slug: "chinigura-rice",
    name: "Chinigura Rice",
    description:
      "Chinigura is a short-grain, aromatic rice from Bangladesh prized for its sweet fragrance and tender texture — ideal for special occasions and polao.",
    category: "rice",
    image: "https://img.sylotea.com/uploads/main/2026/11/c004ee349cb3c9793db1da175e8092ea.webp",
    variants: [
      { label: "1kg", price: 340 },
      { label: "2kg", price: 680 },
      { label: "5kg", price: 1700 },
    ],
  },
  {
    id: 40,
    slug: "katari-atop-rice",
    name: "Katari Atop Rice",
    description:
      "Katari Atop is a traditional Bangladeshi fine rice variety with a natural fragrance and smooth taste, beloved for everyday cooking.",
    category: "rice",
    image: "https://img.sylotea.com/uploads/main/2026/11/fa33d0836c9925b19672e917b6974a6e.webp",
    variants: [
      { label: "1kg", price: 85 },
      { label: "2kg", price: 170 },
      { label: "5kg", price: 425 },
    ],
  },
  // ── Lentils & Pulses ────────────────────────────────────────────
  {
    id: 41,
    slug: "masoor-dal",
    name: "Masoor Dal",
    description:
      "Split red lentils that soften quickly into a smooth dal. Mild and earthy, this is the pot most homes cook through the week.",
    category: "lentils-pulses",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/c73f636714fd845de7e1d1f28f759885.webp",
    variants: [
      { label: "500g", price: 90 },
      { label: "1kg", price: 170 },
      { label: "2kg", price: 330 },
    ],
  },
  {
    id: 42,
    slug: "moong-dal",
    name: "Moong Dal",
    description:
      "Split moong dal with a light, gently sweet taste. It cooks soft and pale, and is often the dal served plain with rice and a little ghee.",
    category: "lentils-pulses",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/2cd670efcad1e8314e8f5b27d0c650df.webp",
    variants: [
      { label: "500g", price: 100 },
      { label: "1kg", price: 190 },
      { label: "2kg", price: 369 },
    ],
  },
  // ── Pickles ─────────────────────────────────────────────────────
  {
    id: 43,
    slug: "mango-pickle",
    name: "Mango Pickle",
    description:
      "Green mango in mustard oil, with mustard seed, chilli, and a little turmeric. Sharp and salty, eaten by the spoon beside hot rice.",
    category: "pickles",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/a022258375973e69b92e246e58a022c2.webp",
    variants: [
      { label: "250g", price: 160 },
      { label: "500g", price: 300 },
      { label: "1kg", price: 560 },
    ],
  },
  // ── Flour & Grains ──────────────────────────────────────────────
  {
    id: 44,
    slug: "whole-wheat-atta",
    name: "Whole Wheat Atta",
    description:
      "Whole wheat flour with the bran left in. Soft enough for daily ruti, paratha, and luchi.",
    category: "flour-grains",
    image: "https://img.sylotea.com/uploads/sylotea/2026/11/8609d1f017adc9f7ac590be587e2c190.webp",
    variants: [
      { label: "1kg", price: 70 },
      { label: "2kg", price: 135 },
      { label: "5kg", price: 320 },
    ],
  },
];

export default products;

export function getProductsByCategory(category: CategorySlug): Product[] {
  return products.filter((p) => p.category === category);
}

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getFeaturedProducts(): Product[] {
  // Home carousel: the 3 teas
  return products.filter((p) => p.category === "tea");
}
