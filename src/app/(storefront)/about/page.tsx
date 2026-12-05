import type { Metadata } from "next";
import Image from "next/image";
import PageHeader from "@/shared/ui/PageHeader";
import JsonLd from "@/components/seo/JsonLd";
import { site } from "@/shared/config/site";
import { breadcrumbJsonLd } from "@/shared/lib/seo";

export const metadata: Metadata = {
  title: "About Us",
  description: `Meet the founder and team behind SyloTea. ${site.tagline} — premium tea and traditional pantry staples from Sylhet, sold at sylotea.com.`,
  alternates: { canonical: "/about" },
  openGraph: {
    title: `About Us | ${site.name}`,
    description: `Meet the people behind SyloTea. ${site.tagline}.`,
    url: "/about",
  },
};

const team = [
  { name: "Gazi Maksudur Rahman",  role: "Full Stack Engineer (Partner)",image: "https://img.sylotea.com/uploads/main/2026/11/fce89c5707a05240fca39959f6eb0b2d.webp"   },
  { name: "Abdus Samad (Sadi)",      role: "Accounting Manager (Partner)", image: "https://img.sylotea.com/uploads/main/2026/11/a3bafa9590935e6d90f2551f4e8be268.webp" },
  { name: "Akib Ahmed",              role: "Admin (Partner)",              image: "https://img.sylotea.com/uploads/main/2026/11/1e056ef120b2d3e4de2d90bc5fbd9bca.webp"   },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About Us", path: "/about" },
        ])}
      />
      <PageHeader
        title="About Us"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]}
      />

      {/* ── Founder story ── */}
      <section className="py-16">
        <div className="max-w-[1320px] mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            {/* Owner photo — 635×635 square */}
            <div style={{ position: "relative", width: "100%", aspectRatio: "1/1" }}>
              <Image
                src="https://img.sylotea.com/uploads/main/2026/11/9f441f5f9dd6dded32089bce803f0224.webp"
                alt="Shahidur Rahman — Founder of SyloTea"
                fill
                sizes="(max-width: 1024px) 90vw, 45vw"
                className="object-cover rounded"
                style={{ borderRadius: 8 }}
              />
            </div>

            <div>
              <h2
                className="font-bold mb-4"
                style={{ color: "var(--color-dark)", fontSize: "1.875rem" }}
              >
                Meet Shahidur Rahman
              </h2>
              {[
                "Growing up in the heart of Sylhet, Shahidur learned early that the best meals started with the purest ingredients — fragrant rice, hand-pounded spices, and golden, aromatic honey.",
                "Years later, living in the city, he noticed that these authentic tastes were getting harder to find. The market was flooded with adulterated goods that lacked soul. Driven by a desire to reconnect with his roots, he founded SyloTea.",
                "Today, Shahidur personally travels to select suppliers, tasting and testing every batch to ensure it meets his standard of \u201cGrandma\u2019s Kitchen\u201d quality. His mission is simple: to bring the authentic taste of Bengali tradition to your table.",
                "At SyloTea, we don't just sell groceries. We deliver trust, tradition, and the authentic taste of Bengal.",
                "SyloTea is not just a brand. It is a movement to bring back the taste of tradition. Shahidur believes that food is more than fuel — it is memory, culture, and love passed down through generations.",
                "His mission is simple yet powerful: to reconnect families with the authentic taste of Bengal by delivering pure, traditionally sourced pantry staples directly to their homes.",
              ].map((para, i) => {
                const first = para.indexOf("Shahidur");
                const linkFirstOnly = i === 0 && first !== -1;

                return (
                  <p
                    key={i}
                    className="mb-4"
                    style={{ color: "#4b5563", lineHeight: 1.75 }}
                  >
                    {linkFirstOnly ? (
                      <>
                        {para.slice(0, first)}
                        <a
                          href="https://shahidur.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[var(--color-primary)] underline-offset-2 hover:underline"
                        >
                          Shahidur
                        </a>
                        {para.slice(first + "Shahidur".length)}
                      </>
                    ) : (
                      para
                    )}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── Team ── */}
      <section className="py-16" style={{ background: "var(--color-light)" }}>
        <div className="max-w-[1320px] mx-auto px-4">
          <div
            className="section-title text-center mx-auto mb-12"
            style={{ maxWidth: 500 }}
          >
            <p
              className="font-semibold italic mb-1"
              style={{ color: "var(--color-primary)", fontSize: "1.125rem" }}
            >
              About
            </p>
            <h2
              className="font-bold"
              style={{ color: "var(--color-dark)", fontSize: "2.25rem" }}
            >
              Business Team
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {team.map((member) => (
              <article
                key={member.name}
                className="team-card overflow-hidden rounded-2xl bg-white text-center"
              >
                <div className="relative aspect-[3/2] bg-[var(--color-light)]">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 33vw"
                    className="object-contain object-center"
                  />
                </div>
                <div className="p-5">
                  <h4 className="team-card-name mb-1 font-bold" style={{ fontSize: "1.25rem" }}>
                    {member.name}
                  </h4>
                  <p style={{ color: "#6b7280", fontSize: "0.875rem" }}>
                    {member.role}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
