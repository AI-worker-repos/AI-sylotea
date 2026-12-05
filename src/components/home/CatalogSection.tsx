import Image from "next/image";
import Link from "next/link";
import { getActiveCategories } from "@/shared/db/queries";

export default async function CatalogSection() {
  const categories = await getActiveCategories().catch((err) => {
    console.error("[CatalogSection] getActiveCategories failed:", err);
    return [] as Awaited<ReturnType<typeof getActiveCategories>>;
  });

  return (
    <section className="py-20">
      <div className="max-w-[1320px] mx-auto px-4">
        {/* Section title */}
        <div
          className="section-title text-center mx-auto mb-12"
          style={{ maxWidth: 500 }}
        >
          <p
            className="font-semibold italic mb-1"
            style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
          >
            Stay Healthy with SyloTea&apos;s Premium Products 🌱
          </p>
          <h2
            className="font-bold"
            style={{ color: "var(--color-dark)", fontSize: "2.25rem" }}
          >
            Explore Catalog
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div key={cat.slug} className="store-item text-center rounded overflow-hidden shadow-sm">
              {/* Category images: 600×400 — display in 224 px tall container */}
              <div style={{ position: "relative", height: 224 }}>
                {cat.image_url ? (
                  <Image
                    src={cat.image_url}
                    alt={cat.label}
                    fill
                    className="object-cover object-center"
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 420px"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-6xl bg-[var(--color-light)]">
                    {cat.emoji}
                  </div>
                )}
              </div>
              <div className="p-4">
                <h4
                  className="font-bold"
                  style={{ color: "var(--color-dark)", fontSize: "1.25rem" }}
                >
                  {cat.emoji} {cat.label}
                </h4>
              </div>
              <div className="store-overlay">
                <Link
                  href={`/shop?category=${cat.slug}`}
                  style={{
                    display: "inline-block",
                    background: "var(--color-dark)",
                    color: "#fff",
                    borderRadius: 9999,
                    padding: "8px 24px",
                    fontSize: "0.875rem",
                    fontWeight: 600,
                    textDecoration: "none",
                    transition: "background 0.3s",
                  }}
                >
                  Find More →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
