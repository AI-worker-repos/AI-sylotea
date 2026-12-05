import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",

  /*
   * basePath — URL prefix the app is mounted at (env only, never hard-code).
   *
   * Production (sylotea.com / www) → leave BASE_PATH unset or empty → ""
   * Staging under a subpath        → e.g. BASE_PATH=/beta
   *
   * If you previously ran beta.sylotea.com with BASE_PATH=/beta, remove that
   * variable on the production Node.js App before deploying the root site.
   */
  basePath: process.env.BASE_PATH ?? "",

  /*
   * Keep @react-pdf/renderer as a native Node require (already in Next's
   * default external list). Explicit so cPanel standalone tracing stays stable.
   */
  serverExternalPackages: ["@react-pdf/renderer"],

  experimental: {
    agentUpgrade: "security",
  },


  /* ── Images ── */
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "img.sylotea.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "i.ibb.co.com" },
    ],
  },

  /* ── Redirects for old HTML URLs ── */
  async redirects() {
    return [
      { source: "/index.html",              destination: "/",                     permanent: true },
      { source: "/about.html",              destination: "/about",                permanent: true },
      { source: "/contact.html",            destination: "/contact",              permanent: true },
      { source: "/tea.html",                destination: "/shop?category=tea",             permanent: true },
      { source: "/spices.html",             destination: "/shop?category=spices",          permanent: true },
      { source: "/nuts-and-others.html",    destination: "/shop?category=nuts-and-others", permanent: true },
      { source: "/oil.html",                destination: "/shop?category=oil",             permanent: true },
      { source: "/honey.html",              destination: "/shop?category=honey",           permanent: true },
      { source: "/sugar-and-jaggery.html",  destination: "/shop?category=sugar-and-jaggery", permanent: true },
      { source: "/ghee.html",               destination: "/shop?category=ghee",            permanent: true },
      { source: "/dates.html",              destination: "/shop?category=dates",           permanent: true },
      { source: "/rice.html",               destination: "/shop?category=rice",            permanent: true },
    ];
  },
};

export default nextConfig;
