import type { Metadata } from "next";
import { Merienda, Open_Sans } from "next/font/google";
import "./globals.css";
import JsonLd from "@/components/seo/JsonLd";
import { site } from "@/shared/config/site";
import { organizationJsonLd, websiteJsonLd } from "@/shared/lib/seo";

const merienda = Merienda({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  variable: "--font-merienda",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-open-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "SyloTea",
    "Taste The Tradition",
    "Sylhet tea",
    "buy tea online Bangladesh",
    "premium tea",
    "Bengali pantry",
    "spices",
    "honey",
    "sylotea.com",
  ],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: site.url,
    siteName: site.name,
    locale: "en_US",
    type: "website",
    images: [{ url: site.ogImage, alt: `${site.name} — ${site.tagline}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    images: [site.ogImage],
    site: "@SyloTea",
    creator: "@SyloTea",
  },
  icons: {
    icon: [
      { url: "https://img.sylotea.com/uploads/main/2026/11/e6121c56f278a2c610655ad58752e268.webp", sizes: "any" },
      { url: "https://img.sylotea.com/uploads/main/2026/11/e6121c56f278a2c610655ad58752e268.webp" },
    ],
    apple: { url: "https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp" },
  },
};

/**
 * Root shell only — fonts, metadata, JSON-LD.
 * Storefront chrome lives in (storefront)/layout.tsx so /admin is not wrapped
 * by Header, Footer, CartDrawer, or WhatsApp.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${merienda.variable} ${openSans.variable}`}
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
        {children}
      </body>
    </html>
  );
}
