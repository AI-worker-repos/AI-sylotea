import { site } from "@/shared/config/site";

export function absoluteUrl(path = "/") {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return new URL(path, site.url).toString();
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    "@id": `${site.url}/#organization`,
    name: site.name,
    slogan: site.tagline,
    url: site.url,
    description: site.description,
    image: absoluteUrl("https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp"),
    logo: absoluteUrl("https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp"),
    email: site.contact.email[0],
    telephone: site.contact.phone[0],
    address: {
      "@type": "PostalAddress",
      streetAddress: "Probaho 9, Taltola",
      addressLocality: "Sylhet",
      postalCode: "3100",
      addressCountry: "BD",
    },
    areaServed: ["BD", "GB"],
    sameAs: Object.values(site.social),
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#website`,
    name: site.name,
    url: site.url,
    description: site.description,
    slogan: site.tagline,
    publisher: { "@id": `${site.url}/#organization` },
    inLanguage: "en",
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
